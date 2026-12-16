<?php
/**
 * 001studio | PHP API Bootstrap
 * Loads .env, initializes PDO MySQL, session security, and shared helpers.
 */

declare(strict_types=1);

// Load .env once
(function (): void {
    $envPath = dirname(__DIR__) . '/.env';
    if (!is_file($envPath)) {
        return;
    }
    $lines = file($envPath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    if ($lines === false) {
        return;
    }
    foreach ($lines as $line) {
        $trimmed = trim($line);
        if ($trimmed === '' || str_starts_with($trimmed, '#')) {
            continue;
        }
        $pos = strpos($trimmed, '=');
        if ($pos === false) {
            continue;
        }
        $key = trim(substr($trimmed, 0, $pos));
        $val = trim(substr($trimmed, $pos + 1));
        if ((str_starts_with($val, '"') && str_ends_with($val, '"')) ||
            (str_starts_with($val, "'") && str_ends_with($val, "'"))) {
            $val = substr($val, 1, -1);
        }
        if ($key !== '' && getenv($key) === false) {
            putenv("{$key}={$val}");
            $_ENV[$key] = $val;
        }
    }
})();

function env_val(string $key, string $default = ''): string
{
    $val = $_ENV[$key] ?? getenv($key);
    return ($val === false || $val === null) ? $default : (string)$val;
}

function is_prod(): bool
{
    return env_val('APP_ENV', 'local') === 'production';
}

// Configure secure error handling
error_reporting(E_ALL);
ini_set('display_errors', is_prod() ? '0' : '0');
ini_set('log_errors', '1');

function db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $host = env_val('DB_HOST', '127.0.0.1');
    $port = env_val('DB_PORT', '3306');
    $name = env_val('DB_NAME', 'studio001');
    $user = env_val('DB_USER', 'root');
    $pass = env_val('DB_PASS', '');

    $dsn = "mysql:host={$host};port={$port};dbname={$name};charset=utf8mb4";
    $pdo = new PDO($dsn, $user, $pass, [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ]);

    return $pdo;
}

function json_response(array $data, int $status = 200): never
{
    if (!headers_sent()) {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        header('X-Content-Type-Options: nosniff');
    }
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function read_json_body(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return [];
    }
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        json_response(['error' => 'Invalid JSON request body'], 400);
    }
    return $decoded;
}

function uuid_v4(): string
{
    $data = random_bytes(16);
    $data[6] = chr((ord($data[6]) & 0x0f) | 0x40);
    $data[8] = chr((ord($data[8]) & 0x3f) | 0x80);
    return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($data), 4));
}

function start_admin_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');

    session_name('STUDIO001_ADM');
    session_set_cookie_params([
        'lifetime' => 0,
        'path'     => '/',
        'secure'   => $isHttps,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

function require_admin(): array
{
    start_admin_session();
    if (empty($_SESSION['admin_id'])) {
        json_response(['error' => 'Unauthorized'], 401);
    }
    return [
        'id'    => (int)$_SESSION['admin_id'],
        'email' => (string)($_SESSION['admin_email'] ?? ''),
        'name'  => (string)($_SESSION['admin_name'] ?? 'Store Manager'),
    ];
}

function client_ip(): string
{
    return (string)($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0');
}

/**
 * Lightweight MySQL-backed sliding/fixed window rate limiter.
 */
function check_rate_limit(PDO $pdo, string $endpoint, int $maxHits = 10, int $windowSec = 60): void
{
    $ipHash = hash('sha256', client_ip());
    $now = time();

    $stmt = $pdo->prepare('SELECT window_start, hits FROM rate_limits WHERE ip_hash = :ip AND endpoint = :ep');
    $stmt->execute([':ip' => $ipHash, ':ep' => $endpoint]);
    $row = $stmt->fetch();

    if (!$row || ($now - (int)$row['window_start']) >= $windowSec) {
        $up = $pdo->prepare(
            'INSERT INTO rate_limits (ip_hash, endpoint, window_start, hits)
             VALUES (:ip, :ep, :ws, 1)
             ON DUPLICATE KEY UPDATE window_start = VALUES(window_start), hits = 1'
        );
        $up->execute([':ip' => $ipHash, ':ep' => $endpoint, ':ws' => $now]);
        return;
    }

    if ((int)$row['hits'] >= $maxHits) {
        json_response(['error' => 'Too many requests. Please wait a minute and try again.'], 429);
    }

    $inc = $pdo->prepare('UPDATE rate_limits SET hits = hits + 1 WHERE ip_hash = :ip AND endpoint = :ep');
    $inc->execute([':ip' => $ipHash, ':ep' => $endpoint]);
}

function map_product_row(array $row): array
{
    $sizes = json_decode((string)$row['sizes'], true);
    $inventory = json_decode((string)$row['inventory'], true);

    return [
        'id'          => (int)$row['id'],
        'title'       => (string)$row['title'],
        'fabric'      => (string)$row['fabric'],
        'priceLKR'    => (float)$row['price_lkr'],
        'priceUSD'    => (float)$row['price_usd'],
        'image'       => (string)$row['image_url'],
        'description' => (string)$row['description'],
        'handFeel'    => (string)$row['hand_feel'],
        'sizes'       => is_array($sizes) ? $sizes : ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'],
        'inventory'   => is_array($inventory) ? $inventory : [],
        'isActive'    => (bool)$row['is_active'],
    ];
}

/**
 * Writes static catalog data/products.json for fast CDN/Apache edge serving.
 */
function regenerate_products_json(PDO $pdo): void
{
    $stmt = $pdo->query('SELECT * FROM products WHERE is_active = 1 ORDER BY id ASC');
    $products = array_map('map_product_row', $stmt->fetchAll());

    $dir = dirname(__DIR__) . '/data';
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
    }
    $target = $dir . '/products.json';
    $tmp = $target . '.tmp';
    file_put_contents($tmp, json_encode(['products' => $products, 'generatedAt' => gmdate('c')], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
    @rename($tmp, $target);
}
