<?php
/**
 * 001studio | Admin Orders Management Endpoint (State Machine Enforced)
 */

declare(strict_types=1);

require_once dirname(__DIR__) . '/bootstrap.php';
require_once dirname(__DIR__) . '/lib/stock.php';

require_admin();
$pdo = db();
$method = $_SERVER['REQUEST_METHOD'];

function allowed_order_transitions(): array
{
    return [
        'pending_payment'        => ['paid', 'cancelled', 'expired'],
        'awaiting_bank_transfer' => ['paid', 'cancelled'],
        'confirmed_cod'          => ['shipped', 'delivered', 'cancelled'],
        'paid'                   => ['shipped', 'delivered', 'refunded', 'cancelled'],
        'shipped'                => ['delivered', 'refunded'],
        'delivered'              => ['refunded'],
        'failed'                 => [],
        'cancelled'              => [],
        'expired'                => [],
        'refunded'               => [],
    ];
}

if ($method === 'GET') {
    $statusFilter = trim((string)($_GET['status'] ?? ''));
    if ($statusFilter !== '' && $statusFilter !== 'ALL') {
        $stmt = $pdo->prepare('SELECT * FROM orders WHERE status = :st ORDER BY created_at DESC LIMIT 200');
        $stmt->execute([':st' => $statusFilter]);
    } else {
        $stmt = $pdo->query('SELECT * FROM orders ORDER BY created_at DESC LIMIT 200');
    }
    $orders = $stmt->fetchAll();

    $itemsStmt = $pdo->prepare('SELECT product_id, title, size, qty, unit_price_lkr FROM order_items WHERE order_id = :oid');

    $result = [];
    foreach ($orders as $o) {
        $itemsStmt->execute([':oid' => $o['id']]);
        $items = $itemsStmt->fetchAll();

        $result[] = [
            'id'              => $o['id'],
            'orderNumber'     => '001-' . str_pad((string)$o['order_no'], 5, '0', STR_PAD_LEFT),
            'customerName'    => $o['customer_name'],
            'customerPhone'   => $o['phone'],
            'customerEmail'   => $o['email'],
            'deliveryAddress' => $o['address'],
            'district'        => $o['district'],
            'deliveryNotes'   => $o['notes'],
            'subtotalLKR'     => (float)$o['subtotal_lkr'],
            'shippingFeeLKR'  => (float)$o['shipping_lkr'],
            'totalAmountLKR'  => (float)$o['total_lkr'],
            'paymentMethod'   => $o['payment_method'],
            'bankReferenceNo' => $o['bank_ref_no'],
            'hasBankSlip'     => !empty($o['bank_slip_path']),
            'status'          => $o['status'],
            'createdAt'       => $o['created_at'],
            'items'           => array_map(static fn(array $i): array => [
                'productId'    => (int)$i['product_id'],
                'title'        => $i['title'],
                'size'         => $i['size'],
                'quantity'     => (int)$i['qty'],
                'unitPriceLKR' => (float)$i['unit_price_lkr'],
            ], $items),
        ];
    }

    json_response(['orders' => $result]);
}

if ($method === 'PATCH') {
    $b = read_json_body();
    $orderId = trim((string)($b['orderId'] ?? ''));
    $nextStatus = trim((string)($b['status'] ?? ''));

    if ($orderId === '' || $nextStatus === '') {
        json_response(['error' => 'orderId and status are required.'], 400);
    }

    $transitions = allowed_order_transitions();

    try {
        $pdo->beginTransaction();

        $stmt = $pdo->prepare('SELECT id, status FROM orders WHERE id = :id FOR UPDATE');
        $stmt->execute([':id' => $orderId]);
        $order = $stmt->fetch();

        if (!$order) {
            $pdo->rollBack();
            json_response(['error' => 'Order not found.'], 404);
        }

        $current = (string)$order['status'];
        $allowed = $transitions[$current] ?? [];
        if (!in_array($nextStatus, $allowed, true)) {
            $pdo->rollBack();
            json_response(['error' => "Transition from '{$current}' to '{$nextStatus}' is not allowed."], 400);
        }

        $upd = $pdo->prepare('UPDATE orders SET status = :st WHERE id = :id');
        $upd->execute([':st' => $nextStatus, ':id' => $orderId]);

        $releasedStock = false;
        if (in_array($nextStatus, ['cancelled', 'expired'], true)) {
            release_order_stock($pdo, $orderId);
            $releasedStock = true;
        }

        $pdo->commit();

        if ($releasedStock) {
            regenerate_products_json($pdo);
        }

        json_response(['ok' => true, 'orderId' => $orderId, 'status' => $nextStatus]);
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        error_log('[001studio admin orders] ' . $e->getMessage());
        json_response(['error' => 'Failed to update order status.'], 500);
    }
}

json_response(['error' => 'Method not allowed'], 405);
