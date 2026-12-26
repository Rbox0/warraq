<?php
require_once __DIR__ . '/../bootstrap.php';
require_method('GET');

json_response(require __DIR__ . '/../data/branches.php');
