<?php
/**
 * 001studio | Authoritative Server-Side Order Creation
 * Reads real prices from MySQL, reserves stock atomically, and initiates payment.
 */

declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/lib/shipping.php';
require_once __DIR__ . '/lib/stock.php';
require_once __DIR__ . '/lib/providers/ProviderFactory.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_response(['error' => 'Method not allowed'], 405);
}

$pdo = db();
check_rate_limit($pdo, 'create_order', 8, 60);

$body = read_json_body();

// Honeypot check
if (!empty($body['website'])) {
    json_response(['error' => 'Invalid submission'], 400);
}

// Validate payment method
$method = strtolower(trim((string)($body['method'] ?? '')));
$allowedMethods = ['cod', 'bank_transfer', 'card', 'koko', 'mintpay'];
if (!in_array($method, $allowedMethods, true)) {
    json_response(['error' => 'Invalid payment method'], 400);
}

// Validate customer details
$customer = is_array($body['customer'] ?? null) ? $body['customer'] : [];
$name     = trim((string)($customer['name'] ?? ''));
$phone    = trim((string)($customer['phone'] ?? ''));
$email    = trim((string)($customer['email'] ?? ''));
$address  = trim((string)($customer['address'] ?? ''));
$district = trim((string)($body['district'] ?? ''));
$notes    = trim((string)($customer['notes'] ?? ''));

if (mb_strlen($name) < 2 || mb_strlen($name) > 150) {
    json_response(['error' => 'Please enter your full name (2–150 characters).'], 400);
}
$digits = preg_replace('/\D+/', '', $phone) ?? '';
if (strlen($digits) < 9 || strlen($digits) > 15) {
    json_response(['error' => 'Please enter a valid Sri Lankan mobile number.'], 400);
}
if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    json_response(['error' => 'Please enter a valid email address.'], 400);
}
if (mb_strlen($address) < 5 || mb_strlen($address) > 500) {
    json_response(['error' => 'Please enter your full delivery address.'], 400);
}
$validDistricts = district_zone_map();
if (!array_key_exists($district, $validDistricts)) {
    json_response(['error' => 'Please select a valid delivery district.'], 400);
}
if (mb_strlen($notes) > 500) {
    $notes = mb_substr($notes, 0, 500);
}

// Validate items
$rawItems = $body['items'] ?? [];
if (!is_array($rawItems) || count($rawItems) === 0 || count($rawItems) > 20) {
    json_response(['error' => 'Your shopping bag is empty or exceeds the item limit.'], 400);
}

$items = [];
foreach ($rawItems as $item) {
    if (!is_array($item)) {
        json_response(['error' => 'Invalid cart item format.'], 400);
    }
    $pid  = (int)($item['productId'] ?? $item['id'] ?? 0);
    $size = trim((string)($item['size'] ?? ''));
    $qty  = (int)($item['qty'] ?? $item['quantity'] ?? 0);
    if ($pid <= 0 || $size === '' || strlen($size) > 16 || $qty < 1 || $qty > 10) {
        json_response(['error' => 'Invalid product, size, or quantity (max 10 per item).'], 400);
    }
    $items[] = ['productId' => $pid, 'size' => $size, 'qty' => $qty];
}

// Handle bank transfer slip / reference
$bankRef = trim((string)($body['bankRef'] ?? ''));
$bankSlipDataUrl = (string)($body['bankSlipDataUrl'] ?? '');
$savedSlipPath = null;

if ($method === 'bank_transfer') {
    if ($bankRef === '' && $bankSlipDataUrl === '') {
        json_response(['error' => 'Please upload your bank deposit slip or enter the transaction reference number.'], 400);
    }
    if ($bankSlipDataUrl !== '') {
        if (!preg_match('/^data:(image\/(?:jpeg|png|webp)|application\/pdf);base64,(.+)$/s', $bankSlipDataUrl, $m)) {
            json_response(['error' => 'Bank slip must be a JPG, PNG, WebP image or PDF.'], 400);
        }
        $mime = $m[1];
        $decoded = base64_decode($m[2], true);
        if ($decoded === false || strlen($decoded) > 5 * 1024 * 1024) {
            json_response(['error' => 'Bank slip exceeds 5MB limit or is corrupted.'], 400);
        }
        $ext = match ($mime) {
            'image/jpeg'      => 'jpg',
            'image/png'       => 'png',
            'image/webp'      => 'webp',
            'application/pdf' => 'pdf',
            default           => 'bin',
        };
        $slipDir = dirname(__DIR__) . '/storage/slips';
        if (!is_dir($slipDir)) {
            @mkdir($slipDir, 0750, true);
        }
        $filename = uuid_v4() . '.' . $ext;
        file_put_contents($slipDir . '/' . $filename, $decoded);
        $savedSlipPath = 'storage/slips/' . $filename;
    }
}

$orderId = uuid_v4();

try {
    $pdo->beginTransaction();

    $subtotalLkr = 0.0;
    $snapshotItems = [];

    foreach ($items as $line) {
        $product = reserve_product_stock($pdo, $line['productId'], $line['size'], $line['qty']);
        $unitPrice = (float)$product['price_lkr'];
        $subtotalLkr += $unitPrice * $line['qty'];

        $snapshotItems[] = [
            'product_id'     => (int)$product['id'],
            'title'          => (string)$product['title'],
            'size'           => $line['size'],
            'qty'            => $line['qty'],
            'unit_price_lkr' => $unitPrice,
        ];
    }

    $shippingLkr = calculate_shipping_lkr($pdo, $subtotalLkr, $district);
    $totalLkr = round($subtotalLkr + $shippingLkr, 2);

    $status = match ($method) {
        'cod'           => 'confirmed_cod',
        'bank_transfer' => 'awaiting_bank_transfer',
        default         => 'pending_payment',
    };
    $expiresAt = ($status === 'pending_payment') ? gmdate('Y-m-d H:i:s', time() + 1800) : null;

    $insertOrder = $pdo->prepare(
        'INSERT INTO orders (
            id, customer_name, phone, email, address, district, notes,
            subtotal_lkr, shipping_lkr, total_lkr, payment_method,
            bank_ref_no, bank_slip_path, status, expires_at
         ) VALUES (
            :id, :name, :phone, :email, :address, :district, :notes,
            :subtotal, :shipping, :total, :method,
            :bank_ref, :bank_slip, :status, :expires_at
         )'
    );
    $insertOrder->execute([
        ':id'         => $orderId,
        ':name'       => $name,
        ':phone'      => $phone,
        ':email'      => $email !== '' ? $email : null,
        ':address'    => $address,
        ':district'   => $district,
        ':notes'      => $notes !== '' ? $notes : null,
        ':subtotal'   => $subtotalLkr,
        ':shipping'   => $shippingLkr,
        ':total'      => $totalLkr,
        ':method'     => $method,
        ':bank_ref'   => $bankRef !== '' ? $bankRef : null,
        ':bank_slip'  => $savedSlipPath,
        ':status'     => $status,
        ':expires_at' => $expiresAt,
    ]);

    $orderNo = (int)$pdo->query("SELECT order_no FROM orders WHERE id = " . $pdo->quote($orderId))->fetchColumn();
    $formattedOrderNo = '001-' . str_pad((string)$orderNo, 5, '0', STR_PAD_LEFT);

    $insertItem = $pdo->prepare(
        'INSERT INTO order_items (order_id, product_id, title, size, qty, unit_price_lkr)
         VALUES (:oid, :pid, :title, :size, :qty, :price)'
    );
    foreach ($snapshotItems as $snap) {
        $insertItem->execute([
            ':oid'   => $orderId,
            ':pid'   => $snap['product_id'],
            ':title' => $snap['title'],
            ':size'  => $snap['size'],
            ':qty'   => $snap['qty'],
            ':price' => $snap['unit_price_lkr'],
        ]);
    }

    $paymentResponse = ['type' => 'complete'];
    if (in_array($method, ['card', 'koko', 'mintpay'], true)) {
        $provider = get_payment_provider($method);
        $paymentResponse = $provider->start([
            'id'            => $orderId,
            'order_no'      => $orderNo,
            'customer_name' => $name,
            'email'         => $email,
            'phone'         => $phone,
            'address'       => $address,
            'district'      => $district,
            'total_lkr'     => $totalLkr,
        ], $snapshotItems);
    }

    $pdo->commit();

    // Update static catalog cache with new stock
    regenerate_products_json($pdo);

    json_response([
        'orderId'     => $orderId,
        'orderNo'     => $formattedOrderNo,
        'status'      => $status,
        'subtotalLKR' => $subtotalLkr,
        'shippingLKR' => $shippingLkr,
        'totalLKR'    => $totalLkr,
        'payment'     => $paymentResponse,
    ], 201);
} catch (RuntimeException $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    if ($savedSlipPath && is_file(dirname(__DIR__) . '/' . $savedSlipPath)) {
        @unlink(dirname(__DIR__) . '/' . $savedSlipPath);
    }
    $msg = $e->getMessage();
    if (str_starts_with($msg, 'OUT_OF_STOCK:')) {
        $itemLabel = substr($msg, strlen('OUT_OF_STOCK:'));
        json_response(['error' => "Sorry, {$itemLabel} just sold out. Please adjust your bag."], 409);
    }
    if (str_starts_with($msg, 'PRODUCT_UNAVAILABLE:') || str_starts_with($msg, 'INVALID_SIZE:')) {
        json_response(['error' => 'One or more items in your bag are no longer available.'], 409);
    }
    json_response(['error' => $msg], 400);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    if ($savedSlipPath && is_file(dirname(__DIR__) . '/' . $savedSlipPath)) {
        @unlink(dirname(__DIR__) . '/' . $savedSlipPath);
    }
    error_log('[001studio create-order] ' . $e->getMessage());
    json_response(['error' => 'Unable to process your order right now. Please try again.'], 500);
}
