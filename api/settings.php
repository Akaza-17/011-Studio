<?php
/**
 * 001studio | Public Store Settings (No secrets)
 */

declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    json_response(['error' => 'Method not allowed'], 405);
}

try {
    $pdo = db();
    $stmt = $pdo->query('SELECT brand_name, whatsapp_number, concierge_email, bank_details, shipping FROM store_settings WHERE id = 1');
    $row = $stmt->fetch();
    if (!$row) {
        json_response(['settings' => null]);
    }
    json_response([
        'settings' => [
            'brandName'      => $row['brand_name'],
            'whatsappNumber' => $row['whatsapp_number'],
            'conciergeEmail' => $row['concierge_email'],
            'bankDetails'    => json_decode((string)$row['bank_details'], true),
            'shipping'       => json_decode((string)$row['shipping'], true),
        ],
    ]);
} catch (Throwable $e) {
    error_log('[001studio settings] ' . $e->getMessage());
    json_response(['error' => 'Unable to load settings'], 500);
}
