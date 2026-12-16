<?php
/**
 * 001studio | Admin Store Settings Endpoint
 */

declare(strict_types=1);

require_once dirname(__DIR__) . '/bootstrap.php';

require_admin();
$pdo = db();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $row = $pdo->query('SELECT * FROM store_settings WHERE id = 1')->fetch();
    json_response([
        'settings' => $row ? [
            'brandName'      => $row['brand_name'],
            'whatsappNumber' => $row['whatsapp_number'],
            'conciergeEmail' => $row['concierge_email'],
            'bankDetails'    => json_decode((string)$row['bank_details'], true),
            'shipping'       => json_decode((string)$row['shipping'], true),
        ] : null,
    ]);
}

if ($method === 'POST') {
    $b = read_json_body();
    $whatsapp = preg_replace('/[^0-9]/', '', (string)($b['whatsappNumber'] ?? '94770000000'));
    $email = trim((string)($b['conciergeEmail'] ?? 'concierge@001studio.lk'));
    $bank = is_array($b['bankDetails'] ?? null) ? $b['bankDetails'] : [];
    $shipping = is_array($b['shipping'] ?? null) ? $b['shipping'] : [];

    $stmt = $pdo->prepare(
        'UPDATE store_settings
         SET whatsapp_number = :wa, concierge_email = :email, bank_details = :bank, shipping = :ship
         WHERE id = 1'
    );
    $stmt->execute([
        ':wa'    => $whatsapp,
        ':email' => $email,
        ':bank'  => json_encode($bank),
        ':ship'  => json_encode($shipping),
    ]);

    json_response(['ok' => true]);
}

json_response(['error' => 'Method not allowed'], 405);
