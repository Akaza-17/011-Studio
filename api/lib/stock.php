<?php
/**
 * 001studio | Atomic Stock Reservation & Release (InnoDB Row Locking)
 */

declare(strict_types=1);

/**
 * Reserves stock inside an active PDO transaction using SELECT ... FOR UPDATE.
 * Returns product row on success, or throws RuntimeException('OUT_OF_STOCK:...') on failure.
 */
function reserve_product_stock(PDO $pdo, int $productId, string $size, int $qty): array
{
    $stmt = $pdo->prepare('SELECT id, title, price_lkr, sizes, inventory, is_active FROM products WHERE id = :id FOR UPDATE');
    $stmt->execute([':id' => $productId]);
    $product = $stmt->fetch();

    if (!$product || !(bool)$product['is_active']) {
        throw new RuntimeException("PRODUCT_UNAVAILABLE:{$productId}");
    }

    $sizes = json_decode((string)$product['sizes'], true) ?: [];
    if (!in_array($size, $sizes, true)) {
        throw new RuntimeException("INVALID_SIZE:{$product['title']} ({$size})");
    }

    $inventory = json_decode((string)$product['inventory'], true);
    if (!is_array($inventory)) {
        $inventory = [];
    }

    $available = (int)($inventory[$size] ?? 0);
    if ($available < $qty) {
        throw new RuntimeException("OUT_OF_STOCK:{$product['title']} (Size {$size})");
    }

    $inventory[$size] = $available - $qty;

    $upd = $pdo->prepare('UPDATE products SET inventory = :inv WHERE id = :id');
    $upd->execute([
        ':inv' => json_encode($inventory),
        ':id'  => $productId,
    ]);

    return $product;
}

/**
 * Releases reserved stock for an order inside an active PDO transaction.
 */
function release_order_stock(PDO $pdo, string $orderId): void
{
    $itemsStmt = $pdo->prepare('SELECT product_id, size, qty FROM order_items WHERE order_id = :oid');
    $itemsStmt->execute([':oid' => $orderId]);
    $items = $itemsStmt->fetchAll();

    foreach ($items as $item) {
        $pStmt = $pdo->prepare('SELECT inventory FROM products WHERE id = :id FOR UPDATE');
        $pStmt->execute([':id' => (int)$item['product_id']]);
        $pRow = $pStmt->fetch();
        if (!$pRow) {
            continue;
        }
        $inv = json_decode((string)$pRow['inventory'], true);
        if (!is_array($inv)) {
            $inv = [];
        }
        $size = (string)$item['size'];
        $inv[$size] = (int)($inv[$size] ?? 0) + (int)$item['qty'];

        $upd = $pdo->prepare('UPDATE products SET inventory = :inv WHERE id = :id');
        $upd->execute([
            ':inv' => json_encode($inv),
            ':id'  => (int)$item['product_id'],
        ]);
    }
}
