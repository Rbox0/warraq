<?php
require_once __DIR__ . '/../bootstrap.php';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    require_csrf();
    $input = request_data();
    $email = is_array($input) && isset($input['email']) && is_string($input['email'])
        ? strtolower(trim($input['email']))
        : '';

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        json_response(['error' => 'بريد إلكتروني غير صالح'], 400);
    }

    try {
        $stmt = $pdo->prepare('INSERT INTO newsletter (email) VALUES (?)');
        $stmt->execute([$email]);
        json_response(['success' => true, 'message' => 'تم الاشتراك بنجاح']);
    } catch (PDOException $e) {
        if ($e->getCode() === '23000') {
            json_response(['error' => 'هذا البريد مشترك بالفعل'], 409);
        }
        error_log($e->getMessage());
        json_response(['error' => 'حدث خطأ أثناء الاشتراك'], 500);
    }
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    require_user('admin');
    $stmt = $pdo->query('SELECT * FROM newsletter ORDER BY subscribed_at DESC');
    json_response($stmt->fetchAll());
}

header('Allow: GET, POST, OPTIONS');
json_response(['error' => 'طريقة الطلب غير مدعومة'], 405);
