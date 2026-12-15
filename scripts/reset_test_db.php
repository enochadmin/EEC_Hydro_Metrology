<?php

$pdo = new PDO('mysql:host=127.0.0.1;port=3306', 'root', '', [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
$pdo->exec('DROP DATABASE IF EXISTS hydro_test');
$pdo->exec('CREATE DATABASE hydro_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
echo 'hydro_test recreated'.PHP_EOL;
