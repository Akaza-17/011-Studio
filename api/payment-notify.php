<?php
/**
 * 001studio | Payment Gateway Webhook (Source of Truth)
 * Verifies signature + amount, records idempotent payment_event, updates order status.
 */

declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/lib/stock.php';
require_once __DIR__ . '/lib/providers/ProviderFactory.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    exit('Method not allowed');
}

$providerName = strtolower(trim((string)($_GET['provider'] ?? 'payhere')));
$methodKey = match ($providerName) {
    'payhere', 'card' => 'card',
    'koko'            => 'koko',
    'mintpay'         => 'mintpay',
    default           => '',
};

if ($methodKey === '') {
    http_response_code(400);
    exit('Unknown provider');
}

$payload = $_POST;
if (empty($payload)) {
    $raw = file_get_contents('php://input');
    $json = $raw ? json_decode($raw, true) : null;
    if (is_array($json)) {
        $payload = $json;
    }
}

$provider = get_payment_provider($methodKey);
$verified = $provider->verify($payload);

if (empty($verified['valid'])) {
    http_response_code(400);
    exit('Bad signature');
}

$orderId     = (string)$verified['orderId'];
$newStatus   = (string)$verified['status'];
$providerRef = (string)$verified['providerRef'];
$statusCode  = (string)$verified['statusCode'];
$paidAmount  = (float)$verified['amount'];

$pdo = db();

try {
    $pdo->beginTransaction();

    $orderStmt = $pdo->prepare('SELECT id, total_lkr, status FROM orders WHERE id = :id FOR UPDATE');
    $orderStmt->execute([':id' => $orderId]);
    $order = $orderStmt->fetch();

    if (!$order) {
        $pdo->rollBack();
        http_response_code(404);
        exit('Order not found');
    }

    // Never trust webhook amount alone — verify against DB total
    if (number_format((float)$order['total_lkr'], 2, '.', '') !== number_format($paidAmount, 2, '.', '')) {
        $pdo->rollBack();
        http_response_code(400);
        exit('Amount mismatch');
    }

    // Idempotency check via UNIQUE (provider, provider_ref, status)
    try {
        $evtStmt = $pdo->prepare(
            'INSERT INTO payment_events (provider, provider_ref, status, order_id, payload)
             VALUES (:prov, :ref, :st, :oid, :payload)'
        );
        $evtStmt->execute([
            ':prov'    => $providerName,
            ':ref'     => $providerRef,
            ':st'      => $statusCode,
            ':oid'     => $orderId,
            ':payload' => json_encode($payload),
        ]);
    } catch (PDOException $e) {
        // 23000 / 1062 = duplicate key -> already processed
        if ($e->getCode() === '23000') {
            $pdo->commit();
            http_response_code(200);
            exit('ok');
        }
        throw $e;
    }

    $currentStatus = (string)$order['status'];

    if ($currentStatus === 'pending_payment') {
        if ($newStatus === 'paid') {
            $upd = $pdo->prepare("UPDATE orders SET status = 'paid' WHERE id = :id AND status = 'pending_payment'");
            $upd->execute([':id' => $orderId]);
        } elseif ($newStatus === 'failed' || $newStatus === 'cancelled') {
            $upd = $pdo->prepare('UPDATE orders SET status = :st WHERE id = :id AND status = \'pending_payment\'');
            $upd->execute([':st' => $newStatus, ':id' => $orderId]);
            release_order_stock($pdo, $orderId);
        }
    }

    $pdo->commit();

    if ($newStatus === 'failed' || $newStatus === 'cancelled') {
        regenerate_products_json($pdo);
    }

    http_response_code(200);
    exit('ok');
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('[001studio payment-notify] ' . $e->getMessage());
    http_response_code(500);
    exit('Server error');
}
