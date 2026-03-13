<?php

declare(strict_types=1);

require __DIR__ . '/auth.php';

requireAdminUser();

$data = getJsonInput();
$email = normalizeEmail((string) ($data['email'] ?? ''));

if ($email === '') {
    respond(422, ['success' => false, 'message' => 'Email is required.']);
}

$accountsXml = loadXmlFile(ACCOUNTS_FILE, 'accounts');
$removed = false;

for ($index = 0; $index < count($accountsXml->user); $index++) {
    if (normalizeEmail((string) $accountsXml->user[$index]->email) === $email) {
        unset($accountsXml->user[$index]);
        $removed = true;
        break;
    }
}

if (!$removed) {
    respond(404, ['success' => false, 'message' => 'Account not found.']);
}

saveXmlFile($accountsXml, ACCOUNTS_FILE);

if (isset($_SESSION['current_user']) && normalizeEmail((string) $_SESSION['current_user']['email']) === $email) {
    $_SESSION = [];
    if (session_status() === PHP_SESSION_ACTIVE) {
        session_destroy();
    }
    writeCurrentUserFile(null);
}

respond(200, ['success' => true, 'message' => 'Account deleted successfully.']);
