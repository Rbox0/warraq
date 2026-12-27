<?php
require_once __DIR__ . '/../../bootstrap.php';
require_user('admin');

$method = $_SERVER['REQUEST_METHOD'];
if ($method === 'GET') {
    $stmt = $pdo->query(
        'SELECT r.id, r.code, r.books, r.total_price, r.branch, r.pickup_date,
                r.status, r.created_at, u.name AS customer_name, u.email AS customer_email
         FROM reservations r
         LEFT JOIN users u ON u.id = r.user_id
         ORDER BY r.created_at DESC'
    );
    json_response($stmt->fetchAll());
}
if ($method !== 'PATCH') {
    header('Allow: GET, PATCH, OPTIONS');
    json_response(['error' => 'طريقة الطلب غير مدعومة'], 405);
}
require_csrf();
$input = request_data();
$id = filter_var($input['id'] ?? null, FILTER_VALIDATE_INT);
$status = $input['status'] ?? '';
if (
    $id === false || $id < 1 ||
    !is_string($status) ||
    !in_array($status, ['pending', 'confirmed', 'ready', 'completed', 'cancelled'], true)
) {
    json_response(['error' => 'رقم الحجز أو حالته غير صالحة'], 422);
}

try {
    $pdo->beginTransaction();
    $stmt = $pdo->prepare('SELECT user_id, status FROM reservations WHERE id = ? FOR UPDATE');
    $stmt->execute([$id]);
    $reservation = $stmt->fetch();
    if (!$reservation) {
        $pdo->rollBack();
        json_response(['error' => 'الحجز غير موجود'], 404);
    }

    if ($reservation['status'] !== $status) {
        $update = $pdo->prepare('UPDATE reservations SET status = ? WHERE id = ?');
        $update->execute([$status, $id]);
        if ($reservation['user_id'] !== null) {
            $notification = $pdo->prepare(
                'INSERT INTO notifications (user_id, reservation_id, status) VALUES (?, ?, ?)'
            );
            $notification->execute([$reservation['user_id'], $id, $status]);
        }
    }
    $pdo->commit();
} catch (PDOException $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log($e->getMessage());
    json_response(['error' => 'تعذر تحديث حالة الحجز'], 500);
}
json_response(['success' => true]);
