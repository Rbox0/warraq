<?php
require_once __DIR__ . '/../../bootstrap.php';
require_method('GET');
require_user('admin');

$stmt = $pdo->query('SELECT id, email, subscribed_at FROM newsletter ORDER BY subscribed_at DESC');
json_response($stmt->fetchAll());
