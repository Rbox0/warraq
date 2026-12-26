<?php
if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit('Not found');
}

require_once __DIR__ . '/../config.php';

$email = strtolower(trim((string) getenv('WARRAQ_ADMIN_EMAIL')));
$password = (string) getenv('WARRAQ_ADMIN_PASSWORD');
$name = trim((string) getenv('WARRAQ_ADMIN_NAME'));

if ($name === '') {
    $name = 'مدير النظام';
}

if (
    !filter_var($email, FILTER_VALIDATE_EMAIL) ||
    strlen($email) > 190 ||
    mb_strlen($name) < 2 ||
    mb_strlen($name) > 120 ||
    strlen($password) < 14 ||
    strlen($password) > 72
) {
    fwrite(STDERR, "Set a valid WARRAQ_ADMIN_EMAIL, WARRAQ_ADMIN_NAME (2-120 characters), and a WARRAQ_ADMIN_PASSWORD of 14-72 bytes.\n");
    exit(1);
}

$stmt = $pdo->prepare(
    "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')"
);

try {
    $stmt->execute([$name, $email, password_hash($password, PASSWORD_DEFAULT)]);
} catch (PDOException $e) {
    if ($e->getCode() === '23000') {
        fwrite(STDERR, "An account with that email already exists. No account was changed.\n");
        exit(1);
    }
    throw $e;
}

fwrite(STDOUT, "Administrator account created: {$email}\n");
