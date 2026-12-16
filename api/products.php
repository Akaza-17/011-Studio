<?php
/**
 * 001studio | Public Products Catalog Endpoint
 */

declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    json_response(['error' => 'Method not allowed'], 405);
}

try {
    $pdo = db();
    $stmt = $pdo->query('SELECT * FROM products WHERE is_active = 1 ORDER BY id ASC');
    $products = array_map('map_product_row', $stmt->fetchAll());
    json_response(['products' => $products]);
} catch (Throwable $e) {
    error_log('[001studio products] ' . $e->getMessage());
    json_response(['error' => 'Unable to load catalog'], 500);
}
