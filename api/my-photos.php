<?php
require 'config.php';

$token = getVisitorToken();
if (!$token) {
    sendError('unauthorized', 'Missing visitor token.', 401);
}

$visitorId = substr(hash('sha256', $token), 0, 12);

try {
    $pdo = getDb();
    
    $stmt = $pdo->prepare("SELECT id, file_path, uploaded_at FROM photos WHERE visitor_id = ? AND is_visible = 1 ORDER BY id ASC");
    $stmt->execute([$visitorId]);
    $photos = $stmt->fetchAll();

    $stmtName = $pdo->prepare("SELECT name FROM photos WHERE visitor_id = ? ORDER BY id DESC LIMIT 1");
    $stmtName->execute([$visitorId]);
    $name = $stmtName->fetchColumn() ?: '';

    foreach ($photos as &$photo) {
        $photo['id'] = (int)$photo['id'];
        $photo['url'] = 'uploads/' . $photo['file_path'];
    }

    sendJson([
        'ok' => true,
        'name' => $name,
        'photos' => $photos
    ]);

} catch (Exception $e) {
    sendError('server_error', 'Database error.', 500);
}
?>