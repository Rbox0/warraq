<?php
require_once __DIR__ . '/../../bootstrap.php';
require_method('GET');
$admin = require_user('admin');

$counts = [
    'books' => (int) $pdo->query('SELECT COUNT(*) FROM books')->fetchColumn(),
    'reservations' => (int) $pdo->query('SELECT COUNT(*) FROM reservations')->fetchColumn(),
    'pending' => (int) $pdo->query(
        "SELECT COUNT(*) FROM reservations WHERE status = 'pending'"
    )->fetchColumn(),
    'customers' => (int) $pdo->query(
        "SELECT COUNT(*) FROM users WHERE role = 'customer'"
    )->fetchColumn(),
    'subscribers' => (int) $pdo->query('SELECT COUNT(*) FROM newsletter')->fetchColumn(),
];

$currentMonth = $pdo->query("SELECT DATE_FORMAT(CURRENT_DATE(), '%Y-%m')")->fetchColumn();
$reservationsByMonth = $pdo->query(
    "SELECT DATE_FORMAT(created_at, '%Y-%m') AS month, COUNT(*) AS total
     FROM reservations
     WHERE created_at >= DATE_FORMAT(DATE_SUB(CURRENT_DATE(), INTERVAL 5 MONTH), '%Y-%m-01')
     GROUP BY DATE_FORMAT(created_at, '%Y-%m')
     ORDER BY month"
)->fetchAll();

$reservationStatuses = array_fill_keys(
    ['pending', 'confirmed', 'ready', 'completed', 'cancelled'],
    0
);
foreach ($pdo->query('SELECT status, COUNT(*) AS total FROM reservations GROUP BY status')->fetchAll() as $row) {
    if (array_key_exists($row['status'], $reservationStatuses)) {
        $reservationStatuses[$row['status']] = (int) $row['total'];
    }
}

$branchReservations = [];
foreach ($pdo->query('SELECT branch, COUNT(*) AS total FROM reservations GROUP BY branch')->fetchAll() as $row) {
    $branchReservations[$row['branch']] = (int) $row['total'];
}
$branches = require __DIR__ . '/../../data/branches.php';
foreach ($branches as &$branch) {
    $branch['reservation_count'] = $branchReservations[$branch['name']] ?? 0;
}
unset($branch);

$recentReservations = $pdo->query(
    'SELECT r.code, r.branch, r.created_at, r.total_price, r.status,
            u.name AS customer_name
     FROM reservations r
     LEFT JOIN users u ON u.id = r.user_id
     ORDER BY r.created_at DESC, r.id DESC
     LIMIT 5'
)->fetchAll();

json_response([
    'admin' => $admin,
    'counts' => $counts,
    'current_month' => $currentMonth,
    'reservations_by_month' => $reservationsByMonth,
    'reservation_statuses' => $reservationStatuses,
    'branches' => $branches,
    'recent_reservations' => $recentReservations,
]);
