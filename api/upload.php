<?php
require 'config.php';

$token = getVisitorToken();
if (!$token) {
    sendError('unauthorized', 'Missing visitor token.', 401);
}

if (!isset($_FILES['photo']) || $_FILES['photo']['error'] !== UPLOAD_ERR_OK) {
    sendError('upload_failed', 'No file uploaded or upload error.', 400);
}

$file = $_FILES['photo'];
$name = trim($_POST['name'] ?? '');
$consent = $_POST['consent'] ?? '0';

if ($consent !== '1') {
    sendError('consent_required', 'Consent is required.', 400);
}

if (empty($name)) {
    sendError('invalid_name', 'Name is required.', 400);
}

if ($file['size'] > MAX_FILE_BYTES) {
    sendError('file_too_large', 'File exceeds 5MB limit.', 413);
}

// Verify MIME type
$finfo = finfo_open(FILEINFO_MIME_TYPE);
$mime = finfo_file($finfo, $file['tmp_name']);
finfo_close($finfo);

$allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
if (!in_array($mime, $allowedMimes)) {
    sendError('invalid_type', 'Only JPEG, PNG, and WebP are allowed.', 400);
}

// Hash the token for DB storage (never store raw tokens)
$tokenHash = password_hash($token, PASSWORD_DEFAULT);
$visitorId = substr(hash('sha256', $token), 0, 12); // Short ID for display

try {
    $pdo = getDb();

    // Check photo limit (we use a different method here; frontend handles real validation, but backend must enforce)
    // For this simple version, we'll just count based on visitor_id.
    // In a production app, you'd map the token hash to a session.
    $stmt = $pdo->prepare("SELECT COUNT(*) FROM photos WHERE visitor_id = ?");
    $stmt->execute([$visitorId]);
    if ($stmt->fetchColumn() >= MAX_PHOTOS_PER_VISITOR) {
        sendError('photo_limit', 'You have reached the maximum number of photos.', 409);
    }

    // Generate unique filename
    $ext = match($mime) {
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
    };
    $filename = uniqid('img_') . '.' . $ext;
    $destination = UPLOAD_DIR . $filename;

    if (!move_uploaded_file($file['tmp_name'], $destination)) {
        sendError('server_error', 'Failed to save file.', 500);
    }

    // Insert into DB
    $stmt = $pdo->prepare("INSERT INTO photos (visitor_token_hash, visitor_id, name, file_path) VALUES (?, ?, ?, ?)");
    $stmt->execute([$tokenHash, $visitorId, $name, $filename]);
    $newId = $pdo->lastInsertId();

    sendJson([
        'ok' => true,
        'photo' => [
            'id' => (int)$newId,
            'visitor_id' => $visitorId,
            'name' => $name,
            'url' => 'uploads/' . $filename,
            'uploaded_at' => date('Y-m-d H:i:s')
        ]
    ]);

} catch (Exception $e) {
    sendError('server_error', 'Database error.', 500);
}
?>
