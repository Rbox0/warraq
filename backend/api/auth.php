<?php
require_once __DIR__ . '/../bootstrap.php';

$action = isset($_GET['action']) && is_string($_GET['action']) ? $_GET['action'] : '';
if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'csrf') {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    json_response(['csrf_token' => $_SESSION['csrf_token']]);
}

if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'me') {
    json_response(['user' => current_user()]);
}

require_method('POST');
require_csrf();

if ($action === 'logout') {
    $_SESSION = [];
    session_regenerate_id(true);
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    json_response(['success' => true]);
}

$input = request_data();

if ($action === 'register') {
    $name = isset($input['name']) && is_string($input['name']) ? trim($input['name']) : '';
    $email = isset($input['email']) && is_string($input['email'])
        ? strtolower(trim($input['email']))
        : '';
    $password = isset($input['password']) && is_string($input['password'])
        ? $input['password']
        : '';

    if (mb_strlen($name) < 2 || mb_strlen($name) > 120) {
        json_response(['error' => 'الاسم يجب أن يتراوح بين حرفين و120 حرفاً'], 422);
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 190) {
        json_response(['error' => 'أدخل بريداً إلكترونياً صالحاً'], 422);
    }
    if (strlen($password) < 10 || strlen($password) > 72) {
        json_response(['error' => 'كلمة المرور يجب أن تتراوح بين 10 و72 بايتاً'], 422);
    }

    try {
        $stmt = $pdo->prepare(
            "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'customer')"
        );
        $stmt->execute([$name, $email, password_hash($password, PASSWORD_DEFAULT)]);
        $user = [
            'id' => (int) $pdo->lastInsertId(),
            'name' => $name,
            'email' => $email,
            'role' => 'customer',
        ];
        session_regenerate_id(true);
        $_SESSION['user'] = $user;
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        json_response(['user' => $user, 'csrf_token' => $_SESSION['csrf_token']], 201);
    } catch (PDOException $e) {
        if ($e->getCode() === '23000') {
            json_response(['error' => 'هذا البريد الإلكتروني مسجل بالفعل'], 409);
        }
        error_log($e->getMessage());
        json_response(['error' => 'تعذر إنشاء الحساب حالياً'], 500);
    }
}

if ($action === 'login') {
    $email = isset($input['email']) && is_string($input['email'])
        ? strtolower(trim($input['email']))
        : '';
    $password = isset($input['password']) && is_string($input['password'])
        ? $input['password']
        : '';
    if ($password === '' || strlen($password) > 72) {
        json_response(['error' => 'البريد الإلكتروني أو كلمة المرور غير صحيحة'], 401);
    }

    $stmt = $pdo->prepare(
        'SELECT id, name, email, password_hash, role FROM users WHERE email = ? LIMIT 1'
    );
    $stmt->execute([$email]);
    $account = $stmt->fetch();
    if (!$account || !password_verify($password, $account['password_hash'])) {
        json_response(['error' => 'البريد الإلكتروني أو كلمة المرور غير صحيحة'], 401);
    }

    if (password_needs_rehash($account['password_hash'], PASSWORD_DEFAULT)) {
        $update = $pdo->prepare('UPDATE users SET password_hash = ? WHERE id = ?');
        $update->execute([password_hash($password, PASSWORD_DEFAULT), $account['id']]);
    }

    unset($account['password_hash']);
    $account['id'] = (int) $account['id'];
    session_regenerate_id(true);
    $_SESSION['user'] = $account;
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    json_response(['user' => $account, 'csrf_token' => $_SESSION['csrf_token']]);
}

json_response(['error' => 'الطلب غير معروف'], 404);
