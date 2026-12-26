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

json_response(['admin' => $admin, 'counts' => $counts]);
