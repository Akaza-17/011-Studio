<?php
/**
 * 001studio | Expire Abandoned Pending Payments & Release Stock
 * Run via cron every 5 minutes: php api/cron-expire-orders.php
 * Or via HTTP with ?key=CRON_SECRET
 */

declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/lib/stock.php';

if (PHP_SAPI !== 'cli') {
    $secret = env_val('CRON_SECRET');
    $given = (string)($_GET['key'] ?? '');
    if ($secret === '' || !hash_equals($secret, $given)) {
        json_response(['error' => 'Forbidden'], 403);
    }
}

$pdo = db();
$expiredCount = 0;

try {
    $pdo->beginTransaction();

    $stmt = $pdo->query(
        "SELECT id FROM orders
         WHERE status = 'pending_payment'
           AND expires_at IS NOT NULL
           AND expires_at < UTC_TIMESTAMP()
         FOR UPDATE"
    );
    $rows = $stmt->fetchAll();

    $upd = $pdo->prepare("UPDATE orders SET status = 'expired' WHERE id = :id");
    foreach ($rows as $row) {
        $oid = (string)$row['id'];
        $upd->execute([':id' => $oid]);
        release_order_stock($pdo, $oid);
        $expiredCount++;
    }

    $pdo->commit();

    if ($expiredCount > 0) {
        regenerate_products_json($pdo);
    }

    if (PHP_SAPI === 'cli') {
        echo "Expired {$expiredCount} order(s).\n";
    } else {
        json_response(['ok' => true, 'expired' => $expiredCount]);
    }
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('[001studio cron-expire] ' . $e->getMessage());
    if (PHP_SAPI === 'cli') {
        fwrite(STDERR, "Error: {$e->getMessage()}\n");
        exit(1);
    }
    json_response(['error' => 'Cron failed'], 500);
}
