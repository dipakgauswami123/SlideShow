<?php
require 'config.php';

$sinceId = isset($_GET['since']) ? (int)$_GET['since'] : 0;

try {
    $pdo = getDb();
    
    // Get visible photos greater than sinceId
    $stmt = $pdo->prepare("SELECT id, visitor_id, name, file_path, uploaded_at FROM photos WHERE is_visible = 1 AND id > ? ORDER BY id ASC");
    $stmt->execute([$sinceId]);
    $photos = $stmt->fetchAll();

    // Get all currently visible IDs (for the display to remove deleted ones)
    $visibleStmt = $pdo->query("SELECT id FROM photos WHERE is_visible = 1");
    $visibleIds = $visibleStmt->fetchAll(PDO::FETCH_COLUMN);

    // Format the URLs
    foreach ($photos as &$photo) {
        $photo['url'] = 'uploads/' . $photo['file_path'];
        $photo['id'] = (int)$photo['id'];
    }

    sendJson([
        'ok' => true,
        'photos' => $photos,
        'visible_ids' => array_map('intval', $visibleIds)
    ]);

} catch (Exception $e) {
    sendError('server_error', 'Database error', 500);
}
?>