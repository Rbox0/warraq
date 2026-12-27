<?php
require_once __DIR__ . '/../bootstrap.php';
require_method('GET');

$branches = $pdo->query(
    'SELECT id, name, hours FROM branches WHERE is_active = 1 ORDER BY id'
)->fetchAll();
json_response($branches);
