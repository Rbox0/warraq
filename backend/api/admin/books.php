<?php
require_once __DIR__ . '/../../bootstrap.php';
require_user('admin');

$method = $_SERVER['REQUEST_METHOD'];
if ($method === 'GET') {
    json_response($pdo->query('SELECT * FROM books ORDER BY title')->fetchAll());
}
if (!in_array($method, ['POST', 'PUT', 'DELETE'], true)) {
    header('Allow: GET, POST, PUT, DELETE, OPTIONS');
    json_response(['error' => 'طريقة الطلب غير مدعومة'], 405);
}
require_csrf();
$input = request_data();

if ($method === 'DELETE') {
    $id = filter_var($input['id'] ?? null, FILTER_VALIDATE_INT);
    if ($id === false || $id < 1) {
        json_response(['error' => 'معرّف الكتاب غير صالح'], 422);
    }

    try {
        $stmt = $pdo->prepare('DELETE FROM books WHERE id = ?');
        $stmt->execute([$id]);
        if (!$stmt->rowCount()) {
            json_response(['error' => 'الكتاب غير موجود'], 404);
        }
        json_response(['success' => true]);
    } catch (PDOException $e) {
        if ($e->getCode() === '23000') {
            json_response(['error' => 'لا يمكن حذف كتاب مرتبط بحجوزات سابقة'], 409);
        }
        error_log($e->getMessage());
        json_response(['error' => 'تعذر حذف الكتاب'], 500);
    }
}

$title = isset($input['title']) && is_string($input['title']) ? trim($input['title']) : '';
$author = isset($input['author']) && is_string($input['author']) ? trim($input['author']) : '';
$category = isset($input['category']) && is_string($input['category']) ? trim($input['category']) : '';
$price = isset($input['price']) && is_numeric($input['price'])
    ? (float) $input['price']
    : false;
$rating = isset($input['rating']) && is_numeric($input['rating'])
    ? (float) $input['rating']
    : false;
$originalPriceInput = $input['original_price'] ?? null;
$originalPrice = $originalPriceInput === '' || $originalPriceInput === null
    ? null
    : (is_numeric($originalPriceInput) ? (float) $originalPriceInput : false);
$availability = $input['availability'] ?? 'ok';
$color = $input['color'] ?? '#123f33';
$pattern = $input['pattern'] ?? 'p-grid';

if (
    $title === '' || mb_strlen($title) > 255 ||
    $author === '' || mb_strlen($author) > 255 ||
    $category === '' || mb_strlen($category) > 100 ||
    $price === false || $price <= 0 ||
    $rating === false || $rating < 0 || $rating > 5 ||
    $originalPrice !== null && ($originalPrice === false || $originalPrice < $price) ||
    !in_array($availability, ['ok', 'low', 'pre', 'out'], true) ||
    !is_string($color) || !preg_match('/^#[0-9a-f]{6}$/i', $color) ||
    !in_array($pattern, ['p-dots', 'p-stripes', 'p-grid', 'p-rays'], true)
) {
    json_response(['error' => 'تحقق من بيانات الكتاب والسعر والتقييم والتوفر'], 422);
}

$values = [$title, $author, $category, $price, $originalPrice, $rating, $availability, $color, $pattern];
if ($method === 'POST') {
    $stmt = $pdo->prepare(
        'INSERT INTO books (title, author, category, price, original_price, rating, availability, color, pattern)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute($values);
    json_response(['success' => true, 'id' => (int) $pdo->lastInsertId()], 201);
}

$id = filter_var($input['id'] ?? null, FILTER_VALIDATE_INT);
if ($id === false || $id < 1) {
    json_response(['error' => 'معرّف الكتاب غير صالح'], 422);
}
$stmt = $pdo->prepare(
    'UPDATE books
     SET title = ?, author = ?, category = ?, price = ?, original_price = ?,
         rating = ?, availability = ?, color = ?, pattern = ?
     WHERE id = ?'
);
$stmt->execute(array_merge($values, [$id]));
if (!$stmt->rowCount()) {
    $check = $pdo->prepare('SELECT id FROM books WHERE id = ?');
    $check->execute([$id]);
    if (!$check->fetch()) {
        json_response(['error' => 'الكتاب غير موجود'], 404);
    }
}
json_response(['success' => true]);
