<?php
/**
 * 001studio | Admin Authentication Endpoint (Email + Password, HttpOnly Session)
 */

declare(strict_types=1);

require_once dirname(__DIR__) . '/bootstrap.php';

start_admin_session();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (!empty($_SESSION['admin_id'])) {
        json_response([
            'authenticated' => true,
            'admin' => [
                'id'    => (int)$_SESSION['admin_id'],
                'email' => (string)($_SESSION['admin_email'] ?? ''),
                'name'  => (string)($_SESSION['admin_name'] ?? 'Store Manager'),
            ],
        ]);
    }
    json_response(['authenticated' => false]);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_response(['error' => 'Method not allowed'], 405);
}

$body = read_json_body();
$action = (string)($body['action'] ?? 'login');

if ($action === 'logout') {
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $p = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000, $p['path'], $p['domain'], $p['secure'], $p['httponly']);
    }
    session_destroy();
    json_response(['authenticated' => false]);
}

$pdo = db();
check_rate_limit($pdo, 'admin_login', 8, 60);

$email = strtolower(trim((string)($body['email'] ?? '')));
$password = (string)($body['password'] ?? '');

if (!filter_var($email, FILTER_VALIDATE_EMAIL) || $password === '') {
    json_response(['error' => 'Please enter both email and password.'], 400);
}

$stmt = $pdo->prepare('SELECT id, email, password_hash, name FROM admins WHERE email = :email LIMIT 1');
$stmt->execute([':email' => $email]);
$admin = $stmt->fetch();

if (!$admin || !password_verify($password, (string)$admin['password_hash'])) {
    json_response(['error' => 'Invalid email or password.'], 401);
}

session_regenerate_id(true);
$_SESSION['admin_id'] = (int)$admin['id'];
$_SESSION['admin_email'] = (string)$admin['email'];
$_SESSION['admin_name'] = (string)$admin['name'];

json_response([
    'authenticated' => true,
    'admin' => [
        'id'    => (int)$admin['id'],
        'email' => (string)$admin['email'],
        'name'  => (string)$admin['name'],
    ],
]);
