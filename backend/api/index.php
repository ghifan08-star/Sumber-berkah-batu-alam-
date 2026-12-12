<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
date_default_timezone_set('Asia/Jakarta');
session_name('sbba_admin');
session_set_cookie_params([
    'lifetime' => 0,
    'path' => '/',
    'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
    'httponly' => true,
    'samesite' => 'Strict',
]);
ini_set('session.use_strict_mode', '1');
session_start();

function respond(int $code, array $data): never {
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    exit;
}
function input(): array {
    $value = json_decode(file_get_contents('php://input'), true);
    if (!is_array($value)) respond(400, ['error' => 'Data JSON tidak valid.']);
    return $value;
}
function needAuth(): int {
    $id = $_SESSION['admin_id'] ?? null;
    if (!is_int($id)) respond(401, ['error' => 'Silakan masuk sebagai admin.']);
    return $id;
}
function needCsrf(): void {
    $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if (!is_string($token) || !hash_equals($_SESSION['csrf'] ?? '', $token)) {
        respond(403, ['error' => 'Sesi tidak valid. Muat ulang halaman.']);
    }
}

$configPath = getenv('SBBA_CONFIG_FILE') ?: dirname(__DIR__, 2) . '/sbba-private/config.php';
if (!is_file($configPath)) respond(503, ['error' => 'Backend admin belum dikonfigurasi.']);
$config = require $configPath;
if (!is_array($config) || strlen((string)($config['app_key'] ?? '')) < 64) {
    respond(503, ['error' => 'Konfigurasi admin belum lengkap.']);
}
try {
    $db = new PDO(
        'mysql:host=' . $config['db_host'] . ';dbname=' . $config['db_name'] . ';charset=utf8mb4',
        $config['db_user'],
        $config['db_pass'],
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]
    );
    $db->exec("SET time_zone = '+07:00'");
} catch (Throwable $error) {
    error_log('SBBA database: ' . $error->getMessage());
    respond(503, ['error' => 'Database admin belum tersedia.']);
}
$action = (string)($_GET['action'] ?? '');
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'POST' && isset($_SERVER['HTTP_ORIGIN'])) {
    $originHost = parse_url($_SERVER['HTTP_ORIGIN'], PHP_URL_HOST);
    $host = explode(':', $_SERVER['HTTP_HOST'] ?? '')[0];
    if (!is_string($originHost) || !hash_equals($host, $originHost)) {
        respond(403, ['error' => 'Asal permintaan tidak diizinkan.']);
    }
}

try {
    if ($action === 'login' && $method === 'POST') {
        $body = input();
        $email = strtolower(trim((string)($body['email'] ?? '')));
        $password = (string)($body['password'] ?? '');
        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || $password === '') {
            respond(400, ['error' => 'Email dan kata sandi wajib diisi.']);
        }
        $ipHash = hash_hmac('sha256', $_SERVER['REMOTE_ADDR'] ?? 'unknown', $config['app_key']);
        $check = $db->prepare('SELECT attempts, last_attempt FROM login_attempts WHERE ip_hash = ?');
        $check->execute([$ipHash]);
        $attempt = $check->fetch();
        if ($attempt && (int)$attempt['attempts'] >= 8 && strtotime($attempt['last_attempt']) > time() - 900) {
            respond(429, ['error' => 'Terlalu banyak percobaan. Coba lagi dalam 15 menit.']);
        }
        $find = $db->prepare('SELECT id, email, password_hash FROM admin_users WHERE email = ?');
        $find->execute([$email]);
        $user = $find->fetch();
        if (!$user || !password_verify($password, $user['password_hash'])) {
            $save = $db->prepare('INSERT INTO login_attempts (ip_hash, attempts, last_attempt) VALUES (?, 1, NOW()) ON DUPLICATE KEY UPDATE attempts = IF(last_attempt < NOW() - INTERVAL 15 MINUTE, 1, attempts + 1), last_attempt = NOW()');
            $save->execute([$ipHash]);
            respond(401, ['error' => 'Email atau kata sandi salah.']);
        }
        $db->prepare('DELETE FROM login_attempts WHERE ip_hash = ?')->execute([$ipHash]);
        session_regenerate_id(true);
        $_SESSION['admin_id'] = (int)$user['id'];
        $_SESSION['email'] = $user['email'];
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
        respond(200, ['email' => $user['email'], 'csrf' => $_SESSION['csrf']]);
    }
    if ($action === 'me' && $method === 'GET') {
        needAuth();
        respond(200, ['email' => $_SESSION['email'], 'csrf' => $_SESSION['csrf']]);
    }
    if ($action === 'logout' && $method === 'POST') {
        needAuth(); needCsrf();
        $_SESSION = [];
        session_destroy();
        respond(200, ['ok' => true]);
    }
    $adminId = needAuth();
    if ($method === 'POST') needCsrf();
    if ($action === 'sales' && $method === 'GET') {
        $query = $db->query("SELECT id, receipt_no, customer_name, payment_method, status, paid_at, total_amount, notes, void_reason FROM sales ORDER BY id DESC LIMIT 100");
        respond(200, ['sales' => $query->fetchAll()]);
    }
    if ($action === 'analytics' && $method === 'GET') {
        $from = (string)($_GET['from'] ?? date('Y-m-01'));
        $to = (string)($_GET['to'] ?? date('Y-m-d'));
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $from) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $to) || $from > $to) {
            respond(400, ['error' => 'Rentang tanggal tidak valid.']);
        }
        $params = [$from . ' 00:00:00', $to . ' 23:59:59'];
        $summary = $db->prepare("SELECT COUNT(*) AS transactions, COALESCE(SUM(total_amount),0) AS revenue, COALESCE(AVG(total_amount),0) AS average_sale FROM sales WHERE status='paid' AND paid_at BETWEEN ? AND ?");
        $summary->execute($params);
        $daily = $db->prepare("SELECT DATE(paid_at) AS day, COUNT(*) AS transactions, SUM(total_amount) AS revenue FROM sales WHERE status='paid' AND paid_at BETWEEN ? AND ? GROUP BY DATE(paid_at) ORDER BY day");
        $daily->execute($params);
        $methods = $db->prepare("SELECT payment_method, COUNT(*) AS transactions, SUM(total_amount) AS revenue FROM sales WHERE status='paid' AND paid_at BETWEEN ? AND ? GROUP BY payment_method ORDER BY revenue DESC");
        $methods->execute($params);
        $top = $db->prepare("SELECT i.product_name, i.unit, SUM(i.quantity) AS quantity, SUM(i.line_total) AS revenue FROM sale_items i JOIN sales s ON s.id=i.sale_id WHERE s.status='paid' AND s.paid_at BETWEEN ? AND ? GROUP BY i.product_id, i.product_name, i.unit ORDER BY revenue DESC LIMIT 5");
        $top->execute($params);
        respond(200, ['summary' => $summary->fetch(), 'daily' => $daily->fetchAll(), 'methods' => $methods->fetchAll(), 'top_products' => $top->fetchAll()]);
    }
    if ($action === 'sale' && $method === 'POST') {
        $body = input();
        $items = $body['items'] ?? null;
        $payment = (string)($body['payment_method'] ?? '');
        if (!is_array($items) || count($items) < 1 || count($items) > 100 || !in_array($payment, ['cash','transfer','qris'], true)) {
            respond(400, ['error' => 'Produk atau metode pembayaran tidak valid.']);
        }
        $catalog = json_decode(file_get_contents($config['catalog_file']), true, 512, JSON_THROW_ON_ERROR);
        $byId = array_column($catalog, null, 'id');
        $lines = []; $total = 0;
        foreach ($items as $item) {
            $id = filter_var($item['product_id'] ?? null, FILTER_VALIDATE_INT);
            $quantity = $item['quantity'] ?? null;
            $unitPrice = $item['unit_price'] ?? null;
            if (!$id || !isset($byId[$id]) || !is_numeric($quantity) || !is_numeric($unitPrice)) respond(400, ['error' => 'Item kasir tidak valid.']);
            $qty = round((float)$quantity, 2);
            $value = filter_var($unitPrice, FILTER_VALIDATE_INT);
            if ($qty <= 0 || $qty > 10000 || $value === false || $value < 0 || $value > 1000000000) respond(400, ['error' => 'Jumlah atau harga tidak valid.']);
            $lineTotal = (int)round($qty * $value);
            if ($lineTotal > 100000000000 || $total + $lineTotal > 100000000000) respond(400, ['error' => 'Total terlalu besar.']);
            $product = $byId[$id];
            $lines[] = [$id, $product['name'], $product['category'], $product['unit'], $qty, $value, $lineTotal];
            $total += $lineTotal;
        }
        if ($total < 1) respond(400, ['error' => 'Total pembayaran harus lebih dari nol.']);
        $customer = trim((string)($body['customer_name'] ?? ''));
        $notes = trim((string)($body['notes'] ?? ''));
        if (mb_strlen($customer) > 190 || mb_strlen($notes) > 2000) respond(400, ['error' => 'Nama atau catatan terlalu panjang.']);
        $receipt = 'SB-' . date('ymd') . '-' . strtoupper(bin2hex(random_bytes(4)));
        $db->beginTransaction();
        $sale = $db->prepare("INSERT INTO sales (receipt_no, customer_name, payment_method, status, paid_at, total_amount, notes, created_by) VALUES (?, ?, ?, 'paid', NOW(), ?, ?, ?)");
        $sale->execute([$receipt, $customer ?: null, $payment, $total, $notes ?: null, $adminId]);
        $saleId = (int)$db->lastInsertId();
        $insert = $db->prepare('INSERT INTO sale_items (sale_id, product_id, product_name, category, unit, quantity, unit_price, line_total) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
        foreach ($lines as $line) $insert->execute([$saleId, ...$line]);
        $db->commit();
        respond(201, ['sale' => ['id' => $saleId, 'receipt_no' => $receipt, 'total_amount' => $total]]);
    }
    if ($action === 'void' && $method === 'POST') {
        $body = input();
        $id = filter_var($body['id'] ?? null, FILTER_VALIDATE_INT);
        $reason = trim((string)($body['reason'] ?? ''));
        if (!$id || mb_strlen($reason) < 5 || mb_strlen($reason) > 255) respond(400, ['error' => 'Alasan pembatalan minimal 5 karakter.']);
        $update = $db->prepare("UPDATE sales SET status='void', void_reason=?, voided_at=NOW() WHERE id=? AND status='paid'");
        $update->execute([$reason, $id]);
        if ($update->rowCount() !== 1) respond(404, ['error' => 'Transaksi tidak ditemukan atau sudah dibatalkan.']);
        respond(200, ['ok' => true]);
    }
    respond(404, ['error' => 'Endpoint tidak ditemukan.']);
} catch (Throwable $error) {
    if ($db->inTransaction()) $db->rollBack();
    error_log('SBBA API: ' . $error->getMessage());
    respond(500, ['error' => 'Terjadi kesalahan server.']);
}
