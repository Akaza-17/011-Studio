<?php
/**
 * 001studio | Private Bank Slip Viewer (Admin Only)
 */

declare(strict_types=1);

require_once dirname(__DIR__) . '/bootstrap.php';

require_admin();

$orderId = trim((string)($_GET['order_id'] ?? ''));
if (!preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i', $orderId)) {
    http_response_code(400);
    exit('Invalid order ID');
}

$pdo = db();
$stmt = $pdo->prepare('SELECT bank_slip_path FROM orders WHERE id = :id');
$stmt->execute([':id' => $orderId]);
$relPath = (string)$stmt->fetchColumn();

if ($relPath === '') {
    http_response_code(404);
    exit('Slip not found');
}

$fullPath = realpath(dirname(__DIR__, 2) . '/' . $relPath);
$slipRoot = realpath(dirname(__DIR__, 2) . '/storage/slips');

if ($fullPath === false || $slipRoot === false || !str_starts_with($fullPath, $slipRoot) || !is_file($fullPath)) {
    http_response_code(404);
    exit('Slip file missing');
}

$ext = strtolower(pathinfo($fullPath, PATHINFO_EXTENSION));
$mime = match ($ext) {
    'jpg', 'jpeg' => 'image/jpeg',
    'png'         => 'image/png',
    'webp'        => 'image/webp',
    'pdf'         => 'application/pdf',
    default       => 'application/octet-stream',
};

header('Content-Type: ' . $mime);
header('X-Content-Type-Options: nosniff');
header('Cache-Control: private, no-store');
readfile($fullPath);
exit;
