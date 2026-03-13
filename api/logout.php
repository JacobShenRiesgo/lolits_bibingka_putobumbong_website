<?php

declare(strict_types=1);

require __DIR__ . '/auth.php';

$_SESSION = [];

if (session_status() === PHP_SESSION_ACTIVE) {
    session_destroy();
}

writeCurrentUserFile(null);

respond(200, ['success' => true, 'message' => 'Logged out successfully.']);