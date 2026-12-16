<?php
/**
 * 001studio | Admin Products CRUD Endpoint
 */

declare(strict_types=1);

require_once dirname(__DIR__) . '/bootstrap.php';

require_admin();
$pdo = db();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $stmt = $pdo->query('SELECT * FROM products ORDER BY id ASC');
    $products = array_map('map_product_row', $stmt->fetchAll());
    json_response(['products' => $products]);
}

if ($method === 'POST') {
    $b = read_json_body();
    $title = trim((string)($b['title'] ?? ''));
    $fabric = trim((string)($b['fabric'] ?? 'Linen'));
    $priceLkr = (float)($b['priceLKR'] ?? 0);
    $priceUsd = (float)($b['priceUSD'] ?? round($priceLkr / 300, 2));
    $image = trim((string)($b['image'] ?? ''));
    $description = trim((string)($b['description'] ?? ''));
    $handFeel = trim((string)($b['handFeel'] ?? ''));
    $sizes = is_array($b['sizes'] ?? null) ? $b['sizes'] : ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'];
    $inventory = is_array($b['inventory'] ?? null) ? $b['inventory'] : ['XS' => 10, 'S' => 10, 'M' => 10, 'L' => 10, 'XL' => 10, '2XL' => 5, '3XL' => 5];

    if ($title === '' || $priceLkr <= 0 || $image === '') {
        json_response(['error' => 'Title, positive LKR price, and image are required.'], 400);
    }

    $stmt = $pdo->prepare(
        'INSERT INTO products (title, fabric, price_lkr, price_usd, image_url, description, hand_feel, sizes, inventory, is_active)
         VALUES (:title, :fabric, :lkr, :usd, :img, :desc, :hf, :sizes, :inv, 1)'
    );
    $stmt->execute([
        ':title'  => $title,
        ':fabric' => $fabric,
        ':lkr'    => $priceLkr,
        ':usd'    => $priceUsd,
        ':img'    => $image,
        ':desc'   => $description,
        ':hf'     => $handFeel,
        ':sizes'  => json_encode(array_values($sizes)),
        ':inv'    => json_encode($inventory),
    ]);

    $id = (int)$pdo->lastInsertId();
    regenerate_products_json($pdo);

    $row = $pdo->query("SELECT * FROM products WHERE id = {$id}")->fetch();
    json_response(['product' => map_product_row($row)], 201);
}

if ($method === 'PUT') {
    $b = read_json_body();
    $id = (int)($b['id'] ?? 0);
    if ($id <= 0) {
        json_response(['error' => 'Valid product ID is required.'], 400);
    }

    $existing = $pdo->prepare('SELECT * FROM products WHERE id = :id');
    $existing->execute([':id' => $id]);
    $row = $existing->fetch();
    if (!$row) {
        json_response(['error' => 'Product not found.'], 404);
    }

    $title = isset($b['title']) ? trim((string)$b['title']) : (string)$row['title'];
    $fabric = isset($b['fabric']) ? trim((string)$b['fabric']) : (string)$row['fabric'];
    $priceLkr = isset($b['priceLKR']) ? (float)$b['priceLKR'] : (float)$row['price_lkr'];
    $priceUsd = isset($b['priceUSD']) ? (float)$b['priceUSD'] : round($priceLkr / 300, 2);
    $image = isset($b['image']) ? trim((string)$b['image']) : (string)$row['image_url'];
    $description = isset($b['description']) ? trim((string)$b['description']) : (string)$row['description'];
    $handFeel = isset($b['handFeel']) ? trim((string)$b['handFeel']) : (string)$row['hand_feel'];
    $sizes = isset($b['sizes']) && is_array($b['sizes']) ? json_encode(array_values($b['sizes'])) : (string)$row['sizes'];
    $inventory = isset($b['inventory']) && is_array($b['inventory']) ? json_encode($b['inventory']) : (string)$row['inventory'];
    $isActive = isset($b['isActive']) ? ((bool)$b['isActive'] ? 1 : 0) : (int)$row['is_active'];

    $upd = $pdo->prepare(
        'UPDATE products
         SET title = :title, fabric = :fabric, price_lkr = :lkr, price_usd = :usd,
             image_url = :img, description = :desc, hand_feel = :hf,
             sizes = :sizes, inventory = :inv, is_active = :active
         WHERE id = :id'
    );
    $upd->execute([
        ':title'  => $title,
        ':fabric' => $fabric,
        ':lkr'    => $priceLkr,
        ':usd'    => $priceUsd,
        ':img'    => $image,
        ':desc'   => $description,
        ':hf'     => $handFeel,
        ':sizes'  => $sizes,
        ':inv'    => $inventory,
        ':active' => $isActive,
        ':id'     => $id,
    ]);

    regenerate_products_json($pdo);
    $updated = $pdo->query("SELECT * FROM products WHERE id = {$id}")->fetch();
    json_response(['product' => map_product_row($updated)]);
}

if ($method === 'DELETE') {
    $id = (int)($_GET['id'] ?? 0);
    if ($id <= 0) {
        json_response(['error' => 'Valid product ID is required.'], 400);
    }

    // Check if product is referenced in historical order_items
    $refCheck = $pdo->prepare('SELECT COUNT(*) FROM order_items WHERE product_id = :id');
    $refCheck->execute([':id' => $id]);
    $hasOrders = (int)$refCheck->fetchColumn() > 0;

    if ($hasOrders) {
        $pdo->prepare('UPDATE products SET is_active = 0 WHERE id = :id')->execute([':id' => $id]);
    } else {
        $pdo->prepare('DELETE FROM products WHERE id = :id')->execute([':id' => $id]);
    }

    regenerate_products_json($pdo);
    json_response(['ok' => true, 'archived' => $hasOrders]);
}

json_response(['error' => 'Method not allowed'], 405);
