<?php
require_once __DIR__ . '/../bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST') {
    $user = require_user();
    require_csrf();
    $input = request_data();

    $books = $input['books'] ?? [];
    $branchId = filter_var($input['branch'] ?? null, FILTER_VALIDATE_INT);
    $pickupDate = $input['pickup_date'] ?? '';

    if (!is_array($books) || $books === [] || $branchId === false || $branchId < 1) {
        json_response(['error' => 'اختر كتاباً وفرع استلام صحيحاً'], 400);
    }

    $branchStmt = $pdo->prepare('SELECT name FROM branches WHERE id = ? AND is_active = 1');
    $branchStmt->execute([$branchId]);
    $branch = $branchStmt->fetch();
    if (!$branch) {
        json_response(['error' => 'فرع الاستلام غير متاح حالياً'], 400);
    }

    $date = is_string($pickupDate) && preg_match('/^\d{4}-\d{2}-\d{2}$/D', $pickupDate)
        ? DateTimeImmutable::createFromFormat('!Y-m-d', $pickupDate)
        : false;
    $dateErrors = DateTimeImmutable::getLastErrors();
    $tomorrow = (new DateTimeImmutable('today'))->modify('+1 day');
    if (
        !$date ||
        ($dateErrors && ($dateErrors['warning_count'] || $dateErrors['error_count'])) ||
        $date->format('Y-m-d') !== $pickupDate ||
        $date < $tomorrow
    ) {
        json_response(['error' => 'اختر تاريخ استلام صحيحاً يبدأ من الغد'], 400);
    }

    $quantities = [];
    foreach ($books as $item) {
        if (!is_array($item)) {
            json_response(['error' => 'بيانات الكتب غير صالحة'], 400);
        }

        $id = filter_var($item['id'] ?? null, FILTER_VALIDATE_INT);
        $quantity = filter_var($item['qty'] ?? null, FILTER_VALIDATE_INT);
        if ($id === false || $id < 1 || $quantity === false || $quantity < 1) {
            json_response(['error' => 'معرّف الكتاب والكمية يجب أن يكونا صحيحين'], 400);
        }
        $quantities[$id] = ($quantities[$id] ?? 0) + $quantity;
    }

    $code = 'WRQ-' . strtoupper(bin2hex(random_bytes(3)));
    $totalPrice = 0;
    $booksText = [];
    $reservationBooks = [];

    try {
        $pdo->beginTransaction();
        $bookStmt = $pdo->prepare(
            'SELECT id, title, price, availability FROM books WHERE id = ? FOR UPDATE'
        );

        foreach ($quantities as $id => $quantity) {
            $bookStmt->execute([$id]);
            $book = $bookStmt->fetch();
            if (!$book || $book['availability'] === 'out') {
                $pdo->rollBack();
                json_response(['error' => 'أحد الكتب غير متاح للحجز حالياً'], 400);
            }

            $book['price'] = (float) $book['price'];
            $totalPrice += $book['price'] * $quantity;
            $booksText[] = $book['title'] . ' (' . $quantity . ')';
            $reservationBooks[] = [
                'id' => (int) $book['id'],
                'quantity' => $quantity,
                'price' => $book['price'],
            ];
        }

        $stmt = $pdo->prepare(
            'INSERT INTO reservations (code, books, total_price, branch, pickup_date, user_id)
             VALUES (?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $code,
            implode('، ', $booksText),
            $totalPrice,
            $branch['name'],
            $date->format('Y-m-d'),
            $user['id'],
        ]);
        $reservationId = (int) $pdo->lastInsertId();

        $itemStmt = $pdo->prepare(
            'INSERT INTO reservation_items (reservation_id, book_id, quantity, unit_price)
             VALUES (?, ?, ?, ?)'
        );
        foreach ($reservationBooks as $item) {
            $itemStmt->execute([
                $reservationId,
                $item['id'],
                $item['quantity'],
                $item['price'],
            ]);
        }

        $pdo->commit();
        json_response([
            'success' => true,
            'code' => $code,
            'total' => $totalPrice,
            'branch' => $branchMap[$branch]['name'],
            'message' => 'تم الحجز بنجاح',
        ]);
    } catch (PDOException $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        error_log($e->getMessage());
        json_response(['error' => 'حدث خطأ أثناء الحجز'], 500);
    }
}

if ($method !== 'GET') {
    header('Allow: GET, POST, OPTIONS');
    json_response(['error' => 'طريقة الطلب غير مدعومة'], 405);
}

$user = require_user();
$action = isset($_GET['action']) && is_string($_GET['action'])
    ? $_GET['action']
    : 'list';
if ($action === 'list') {
    if ($user['role'] === 'admin') {
        json_response(['error' => 'استخدم لوحة الإدارة لعرض الحجوزات'], 403);
    }
    $stmt = $pdo->prepare('SELECT * FROM reservations WHERE user_id = ? ORDER BY created_at DESC');
    $stmt->execute([$user['id']]);
    json_response($stmt->fetchAll());
}

if ($action === 'code') {
    $code = isset($_GET['code']) && is_string($_GET['code']) ? $_GET['code'] : '';
    $stmt = $pdo->prepare('SELECT * FROM reservations WHERE code = ? AND user_id = ?');
    $stmt->execute([$code, $user['id']]);
    $reservation = $stmt->fetch();
    if (!$reservation) {
        json_response(['error' => 'الحجز غير موجود'], 404);
    }
    json_response($reservation);
}

json_response(['error' => 'الطلب غير معروف'], 404);
