<?php
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-CSRF-Token');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit();
}

$documentRoot = realpath($_SERVER['DOCUMENT_ROOT'] ?? '');
$projectRoot = realpath(__DIR__ . DIRECTORY_SEPARATOR . '..');
$sessionPath = '/';
if ($documentRoot && $projectRoot) {
    $documentRoot = rtrim($documentRoot, DIRECTORY_SEPARATOR);
    $documentPrefix = $documentRoot . DIRECTORY_SEPARATOR;
    if (stripos($projectRoot, $documentPrefix) === 0) {
        $relativeRoot = substr($projectRoot, strlen($documentRoot));
        $sessionPath = '/' . trim(str_replace(DIRECTORY_SEPARATOR, '/', $relativeRoot), '/') . '/';
    } elseif (strcasecmp($projectRoot, $documentRoot) === 0) {
        $sessionPath = '/';
    }
}

session_name('WARRAQSESSID');
session_set_cookie_params([
    'httponly' => true,
    'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
    'samesite' => 'Lax',
    'path' => $sessionPath,
]);
ini_set('session.use_strict_mode', '1');
ini_set('session.use_only_cookies', '1');
session_start();

require_once __DIR__ . '/config.php';

function json_response(array $data, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit();
}

function request_data(): array
{
    $data = json_decode(file_get_contents('php://input'), true);
    if (!is_array($data)) {
        json_response(['error' => 'بيانات الطلب غير صالحة'], 400);
    }

    return $data;
}

function current_user(): ?array
{
    global $pdo;

    if (!isset($_SESSION['user']['id'])) {
        return null;
    }

    $stmt = $pdo->prepare('SELECT id, name, email, role FROM users WHERE id = ?');
    $stmt->execute([$_SESSION['user']['id']]);
    $user = $stmt->fetch();
    if (!$user) {
        unset($_SESSION['user']);
        return null;
    }

    $user['id'] = (int) $user['id'];
    $_SESSION['user'] = $user;
    return $user;
}

function require_user(?string $role = null): array
{
    $user = current_user();
    if (!$user || $role !== null && $user['role'] !== $role) {
        json_response(['error' => 'سجّل الدخول بصلاحية مناسبة للمتابعة'], 401);
    }

    return $user;
}

function require_csrf(): void
{
    $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if (
        !isset($_SESSION['csrf_token']) ||
        !is_string($token) ||
        !hash_equals($_SESSION['csrf_token'], $token)
    ) {
        json_response(['error' => 'انتهت صلاحية الطلب. حدّث الصفحة وحاول مجدداً'], 403);
    }
}

function require_method(string $method): void
{
    if ($_SERVER['REQUEST_METHOD'] !== $method) {
        header('Allow: ' . $method . ', OPTIONS');
        json_response(['error' => 'طريقة الطلب غير مدعومة'], 405);
    }
}
