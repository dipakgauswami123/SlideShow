<?php
// Database connection settings
define('DB_HOST', '127.0.0.1');
define('DB_NAME', 'visitor_slideshow');
define('DB_USER', 'root');
define('DB_PASS', ''); // Default XAMPP password is empty

// Upload settings (must match frontend config.js)
define('MAX_FILE_BYTES', 5 * 1024 * 1024);
define('MAX_PHOTOS_PER_VISITOR', 10);
define('UPLOAD_DIR', __DIR__ . '/../uploads/');

// Ensure upload directory exists
if (!is_dir(UPLOAD_DIR)) {
    mkdir(UPLOAD_DIR, 0755, true);
}

function getDb() {
    $dsn = "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=utf8mb4";
    $options = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ];
    return new PDO($dsn, DB_USER, DB_PASS, $options);
}

function sendJson($data, $status = 200) {
    http_response_code($status);
    header('Content-Type: application/json');
    echo json_encode($data);
    exit;
}

function sendError($code, $message, $status = 400) {
    sendJson(['ok' => false, 'error' => ['code' => $code, 'message' => $message]], $status);
}

// Helper to get the token from headers
function getVisitorToken() {
    $headers = getallheaders();
    return $headers['X-Visitor-Token'] ?? null;
}
?>