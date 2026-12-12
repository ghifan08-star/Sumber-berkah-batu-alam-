<?php
declare(strict_types=1);

header('Cache-Control: no-store');
header('X-Frame-Options: DENY');
header('X-Content-Type-Options: nosniff');
header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; form-action 'self'");

function page(string $message, int $status = 200, bool $showForm = true): never {
    http_response_code($status);
    $safe = htmlspecialchars($message, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    echo '<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Siapkan admin Sumber Berkah</title><style>body{font:16px/1.5 system-ui;background:#f4f1eb;color:#29352d;display:grid;place-items:center;min-height:100vh;margin:0;padding:20px}main{width:min(100%,460px);background:#fffefa;border:1px solid #e3dccd;border-radius:20px;padding:32px}h1{font-size:25px;margin:0 0 10px}p{color:#5b655b}label{display:grid;gap:6px;font-weight:650;margin:16px 0}input{font:inherit;padding:12px;border:1px solid #bfc6ba;border-radius:9px;min-width:0}button{font:inherit;background:#294037;color:#fff;border:0;border-radius:9px;padding:12px 18px;cursor:pointer}</style><main><h1>Siapkan admin pertama</h1><p>' . $safe . '</p>';
    if ($showForm) echo '<form method="post"><label>Kunci aplikasi dari config.php<input type="password" name="setup_key" required autocomplete="off"></label><label>Email admin<input type="email" name="email" required autocomplete="email"></label><label>Kata sandi admin (minimal 12 karakter)<input type="password" name="password" minlength="12" required autocomplete="new-password"></label><button type="submit">Buat akun admin</button></form>';
    echo '</main></html>';
    exit;
}

if (empty($_SERVER['HTTPS']) || $_SERVER['HTTPS'] === 'off') page('Buka halaman ini melalui HTTPS.', 403, false);
$configPath = getenv('SBBA_CONFIG_FILE') ?: dirname(__DIR__, 2) . '/sbba-private/config.php';
if (!is_file($configPath)) page('Konfigurasi privat belum ditemukan.', 503, false);
$config = require $configPath;
if (!is_array($config) || strlen((string)($config['app_key'] ?? '')) < 64) page('Konfigurasi privat belum lengkap.', 503, false);
try {
    $db = new PDO('mysql:host=' . $config['db_host'] . ';dbname=' . $config['db_name'] . ';charset=utf8mb4', $config['db_user'], $config['db_pass'], [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
    if ((int)$db->query('SELECT COUNT(*) FROM admin_users')->fetchColumn() > 0) page('Akun admin sudah ada. Hapus file setup-admin.php melalui File Manager.', 410, false);
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') page('Isi kunci aplikasi yang tersimpan di config.php privat. Setelah berhasil, hapus file setup-admin.php dari File Manager.');
    $key = (string)($_POST['setup_key'] ?? '');
    $email = strtolower(trim((string)($_POST['email'] ?? '')));
    $password = (string)($_POST['password'] ?? '');
    if (!hash_equals((string)$config['app_key'], $key)) page('Kunci aplikasi tidak cocok.', 403);
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 190 || strlen($password) < 12) page('Email atau kata sandi tidak valid.', 400);
    $insert = $db->prepare('INSERT INTO admin_users (email, password_hash) VALUES (?, ?)');
    $insert->execute([$email, password_hash($password, PASSWORD_DEFAULT)]);
    page('Akun admin dibuat. Hapus file api/setup-admin.php melalui File Manager, lalu masuk lewat /admin/.', 201, false);
} catch (Throwable $error) {
    error_log('SBBA admin setup: ' . $error->getMessage());
    page('Database belum siap atau penyiapan gagal. Periksa skema dan konfigurasi.', 503, false);
}
