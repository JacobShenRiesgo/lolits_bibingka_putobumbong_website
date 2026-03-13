<?php

declare(strict_types=1);

require __DIR__ . '/auth.php';

$currentUser = $_SESSION['current_user'] ?? null;

if ($currentUser === null) {
    writeCurrentUserFile(null);
    respond(200, ['success' => true, 'loggedIn' => false]);
}

writeCurrentUserFile($currentUser);

respond(200, ['success' => true, 'loggedIn' => true, 'user' => $currentUser]);