<?php
require_once __DIR__ . '/../bootstrap.php';
$user = require_user('customer');

$method = $_SERVER['REQUEST_METHOD'];
if ($method === 'GET') {
    $stmt = $pdo->prepare(
        'SELECT n.id, n.status, n.created_at, n.read_at, r.code
         FROM notifications n
         INNER JOIN reservations r ON r.id = n.reservation_id
         WHERE n.user_id = ?
         ORDER BY n.created_at DESC, n.id DESC
         LIMIT 50'
    );
    $stmt->execute([$user['id']]);
    $notifications = $stmt->fetchAll();
    $unreadStmt = $pdo->prepare(
        'SELECT COUNT(*) FROM notifications WHERE user_id = ? AND read_at IS NULL'
    );
    $unreadStmt->execute([$user['id']]);

    json_response([
        'notifications' => $notifications,
        'unread_count' => (int) $unreadStmt->fetchColumn(),
    ]);
}

if ($method !== 'PATCH') {
    header('Allow: GET, PATCH, OPTIONS');
    json_response(['error' => 'طريقة الطلب غير مدعومة'], 405);
}

require_csrf();
$stmt = $pdo->prepare(
    'UPDATE notifications SET read_at = CURRENT_TIMESTAMP
     WHERE user_id = ? AND read_at IS NULL'
);
$stmt->execute([$user['id']]);
json_response(['success' => true]);
