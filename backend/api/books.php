<?php
require_once __DIR__ . '/../bootstrap.php';
require_method('GET');

$action = $_GET['action'] ?? 'list';

if ($action === 'categories') {
    $stmt = $pdo->query('SELECT DISTINCT category FROM books ORDER BY category');
    json_response($stmt->fetchAll(PDO::FETCH_COLUMN));
}

if ($action !== 'list' && $action !== 'top') {
    json_response(['error' => 'الطلب غير معروف'], 404);
}

$sql = "
    SELECT b.id, b.title, b.author, b.category, b.price, b.original_price,
           b.rating, b.availability, b.color, b.pattern,
           (SELECT COUNT(*) FROM reservation_items ri WHERE ri.book_id = b.id) AS popularity
    FROM books b
";
$params = [];

if ($action === 'top') {
    $sql .= ' ORDER BY popularity DESC, b.id ASC LIMIT 5';
} else {
    $category = isset($_GET['category']) && is_string($_GET['category'])
        ? $_GET['category']
        : '';
    $search = isset($_GET['search']) && is_string($_GET['search'])
        ? trim($_GET['search'])
        : '';
    $sort = isset($_GET['sort']) && is_string($_GET['sort'])
        ? $_GET['sort']
        : 'popular';

    if ($category !== '' && $category !== 'الكل') {
        $sql .= ' WHERE b.category = ?';
        $params[] = $category;
    }

    if ($search !== '') {
        $sql .= $params ? ' AND' : ' WHERE';
        $sql .= ' (b.title LIKE ? OR b.author LIKE ?)';
        $params[] = '%' . $search . '%';
        $params[] = '%' . $search . '%';
    }

    switch ($sort) {
        case 'rate':
            $sql .= ' ORDER BY b.rating DESC, b.id ASC';
            break;
        case 'priceAsc':
            $sql .= ' ORDER BY b.price ASC, b.id ASC';
            break;
        case 'priceDesc':
            $sql .= ' ORDER BY b.price DESC, b.id ASC';
            break;
        default:
            $sql .= ' ORDER BY popularity DESC, b.id ASC';
    }
}

$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$books = $stmt->fetchAll();

foreach ($books as &$book) {
    $book['id'] = (int) $book['id'];
    $book['price'] = (float) $book['price'];
    $book['original_price'] = $book['original_price'] === null ? null : (float) $book['original_price'];
    $book['rating'] = (float) $book['rating'];
    $book['popularity'] = (int) $book['popularity'];
}
unset($book);

json_response($books);
