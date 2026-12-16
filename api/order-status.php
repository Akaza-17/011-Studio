<?php
/**
 * 001studio | Public Order Tracking by Unguessable UUID
 */

declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    json_response(['error' => 'Method not allowed'], 405);
}

$orderId = trim((string)($_GET['id'] ?? ''));
if (!preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i', $orderId)) {
    json_response(['error' => 'Invalid order ID'], 400);
}

try {
    $pdo = db();
    $stmt = $pdo->prepare(
        'SELECT id, order_no, customer_name, district, subtotal_lkr, shipping_lkr, total_lkr,
                payment_method, status, expires_at, created_at
         FROM orders WHERE id = :id'
    );
    $stmt->execute([':id' => $orderId]);
    $order = $stmt->fetch();

    if (!$order) {
        json_response(['error' => 'Order not found'], 404);
    }

    $itemsStmt = $pdo->prepare('SELECT title, size, qty, unit_price_lkr FROM order_items WHERE order_id = :id');
    $itemsStmt->execute([':id' => $orderId]);
    $items = $itemsStmt->fetchAll();

    json_response([
        'order' => [
            'id'            => $order['id'],
            'orderNo'       => '001-' . str_pad((string)$order['order_no'], 5, '0', STR_PAD_LEFT),
            'customerName'  => $order['customer_name'],
            'district'      => $order['district'],
            'subtotalLKR'   => (float)$order['subtotal_lkr'],
            'shippingLKR'   => (float)$order['shipping_lkr'],
            'totalLKR'      => (float)$order['total_lkr'],
            'paymentMethod' => $order['payment_method'],
            'status'        => $order['status'],
            'expiresAt'     => $order['expires_at'],
            'createdAt'     => $order['created_at'],
            'items'         => array_map(static fn(array $i): array => [
                'title'        => $i['title'],
                'size'         => $i['size'],
                'qty'          => (int)$i['qty'],
                'unitPriceLKR' => (float)$i['unit_price_lkr'],
            ], $items),
        ],
    ]);
} catch (Throwable $e) {
    error_log('[001studio order-status] ' . $e->getMessage());
    json_response(['error' => 'Unable to load order'], 500);
}
