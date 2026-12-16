<?php
/**
 * 001studio | Hosting & Database Health Check
 */

declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

try {
    $pdo = db();
    $pdo->query('SELECT 1')->fetchColumn();
    json_response([
        'ok'  => true,
        'db'  => 'connected',
        'php' => PHP_VERSION,
        'ts'  => gmdate('c'),
    ]);
} catch (Throwable $e) {
    error_log('[001studio health] ' . $e->getMessage());
    json_response(['ok' => false, 'error' => 'Database connection failed'], 500);
}
