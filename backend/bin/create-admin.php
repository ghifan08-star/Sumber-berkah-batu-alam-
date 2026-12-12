<?php
declare(strict_types=1);
if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}
$configPath = getenv('SBBA_CONFIG_FILE');
$email = strtolower(trim($argv[1] ?? ''));
$password = getenv('SBBA_ADMIN_PASSWORD');
if (!$configPath || !is_file($configPath) || !filter_var($email, FILTER_VALIDATE_EMAIL) || !$password || strlen($password) < 12) {
    fwrite(STDERR, "Set SBBA_CONFIG_FILE dan SBBA_ADMIN_PASSWORD (minimal 12 karakter), lalu berikan email admin sebagai argumen.\n");
    exit(1);
}
$config = require $configPath;
$db = new PDO(
    'mysql:host=' . $config['db_host'] . ';dbname=' . $config['db_name'] . ';charset=utf8mb4',
    $config['db_user'], $config['db_pass'],
    [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
);
$query = $db->prepare('INSERT INTO admin_users (email, password_hash) VALUES (?, ?) ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash)');
$query->execute([$email, password_hash($password, PASSWORD_DEFAULT)]);
fwrite(STDOUT, "Admin tersimpan: $email\n");
