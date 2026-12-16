<?php
/**
 * 001studio | CLI Admin Setup Script
 * Usage: php database/setup_admin.php <email> <password> [name]
 */

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit('CLI only.');
}

require_once __DIR__ . '/../api/bootstrap.php';

$email = trim($argv[1] ?? '');
$password = $argv[2] ?? '';
$name = trim($argv[3] ?? 'Store Manager');

if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) < 8) {
    fwrite(STDERR, "Usage: php database/setup_admin.php <valid-email> <password-min-8-chars> [name]\n");
    exit(1);
}

$hash = password_hash($password, PASSWORD_DEFAULT);
$pdo = db();

$stmt = $pdo->prepare(
    'INSERT INTO admins (email, password_hash, name)
     VALUES (:email, :hash, :name)
     ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), name = VALUES(name)'
);
$stmt->execute([
    ':email' => strtolower($email),
    ':hash' => $hash,
    ':name' => $name,
]);

echo "Admin user '{$email}' configured successfully.\n";
