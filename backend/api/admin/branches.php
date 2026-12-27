<?php
require_once __DIR__ . '/../../bootstrap.php';
require_user('admin');

$method = $_SERVER['REQUEST_METHOD'];
if ($method === 'GET') {
    $branches = $pdo->query(
        'SELECT b.id, b.name, b.hours, b.is_active, COUNT(r.id) AS reservation_count
         FROM branches b
         LEFT JOIN reservations r ON r.branch = b.name
         GROUP BY b.id, b.name, b.hours, b.is_active
         ORDER BY b.is_active DESC, b.name'
    )->fetchAll();
    json_response($branches);
}
if (!in_array($method, ['POST', 'PUT', 'PATCH'], true)) {
    header('Allow: GET, POST, PUT, PATCH, OPTIONS');
    json_response(['error' => 'طريقة الطلب غير مدعومة'], 405);
}

require_csrf();
$input = request_data();

if ($method === 'PATCH') {
    $id = filter_var($input['id'] ?? null, FILTER_VALIDATE_INT);
    $isActive = filter_var($input['is_active'] ?? null, FILTER_VALIDATE_INT);
    if ($id === false || $id < 1 || !in_array($isActive, [0, 1], true)) {
        json_response(['error' => 'معرّف الفرع أو حالته غير صالحة'], 422);
    }

    $branchStmt = $pdo->prepare('SELECT is_active FROM branches WHERE id = ?');
    $branchStmt->execute([$id]);
    $branch = $branchStmt->fetch();
    if (!$branch) {
        json_response(['error' => 'الفرع غير موجود'], 404);
    }
    if ($isActive === 0 && (int) $branch['is_active'] === 1) {
        $activeCount = $pdo->prepare('SELECT COUNT(*) FROM branches WHERE is_active = 1 AND id <> ?');
        $activeCount->execute([$id]);
        if ((int) $activeCount->fetchColumn() === 0) {
            json_response(['error' => 'يجب إبقاء فرع نشط واحد على الأقل'], 422);
        }
    }

    $stmt = $pdo->prepare('UPDATE branches SET is_active = ? WHERE id = ?');
    $stmt->execute([$isActive, $id]);
    json_response(['success' => true]);
}

$name = isset($input['name']) && is_string($input['name']) ? trim($input['name']) : '';
$hours = isset($input['hours']) && is_string($input['hours']) ? trim($input['hours']) : '';
if ($name === '' || mb_strlen($name) > 100 || $hours === '' || mb_strlen($hours) > 120) {
    json_response(['error' => 'أدخل اسم الفرع (100 حرف كحد أقصى) وساعات العمل (120 حرفاً كحد أقصى)'], 422);
}

if ($method === 'POST') {
    try {
        $stmt = $pdo->prepare('INSERT INTO branches (name, hours) VALUES (?, ?)');
        $stmt->execute([$name, $hours]);
        json_response(['success' => true, 'id' => (int) $pdo->lastInsertId()], 201);
    } catch (PDOException $e) {
        if ($e->getCode() === '23000') {
            json_response(['error' => 'يوجد فرع بهذا الاسم مسبقاً'], 409);
        }
        error_log($e->getMessage());
        json_response(['error' => 'تعذر إضافة الفرع'], 500);
    }
}

$id = filter_var($input['id'] ?? null, FILTER_VALIDATE_INT);
$isActive = filter_var($input['is_active'] ?? null, FILTER_VALIDATE_INT);
if ($id === false || $id < 1 || !in_array($isActive, [0, 1], true)) {
    json_response(['error' => 'معرّف الفرع أو حالته غير صالحة'], 422);
}

$branchStmt = $pdo->prepare('SELECT is_active FROM branches WHERE id = ?');
$branchStmt->execute([$id]);
$branch = $branchStmt->fetch();
if (!$branch) {
    json_response(['error' => 'الفرع غير موجود'], 404);
}
if ($isActive === 0 && (int) $branch['is_active'] === 1) {
    $activeCount = $pdo->prepare('SELECT COUNT(*) FROM branches WHERE is_active = 1 AND id <> ?');
    $activeCount->execute([$id]);
    if ((int) $activeCount->fetchColumn() === 0) {
        json_response(['error' => 'يجب إبقاء فرع نشط واحد على الأقل'], 422);
    }
}

try {
    $stmt = $pdo->prepare(
        'UPDATE branches SET name = ?, hours = ?, is_active = ? WHERE id = ?'
    );
    $stmt->execute([$name, $hours, $isActive, $id]);
    json_response(['success' => true]);
} catch (PDOException $e) {
    if ($e->getCode() === '23000') {
        json_response(['error' => 'يوجد فرع بهذا الاسم مسبقاً'], 409);
    }
    error_log($e->getMessage());
    json_response(['error' => 'تعذر تحديث بيانات الفرع'], 500);
}
