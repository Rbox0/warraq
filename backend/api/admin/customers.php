<?php
require_once __DIR__ . '/../../bootstrap.php';
require_method('GET');
require_user('admin');

$stmt = $pdo->query(
    "SELECT id, name, email, created_at
     FROM users WHERE role = 'customer' ORDER BY created_at DESC"
);
json_response($stmt->fetchAll());
