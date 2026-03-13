<?php

declare(strict_types=1);

require __DIR__ . '/auth.php';

requireAdminUser();

$accountsXml = loadXmlFile(ACCOUNTS_FILE, 'accounts');
$accounts = [];

foreach ($accountsXml->user as $user) {
    $accounts[] = [
        'name' => (string) $user->name,
        'email' => (string) $user->email,
        'createdAt' => (string) $user->createdAt,
    ];
}

respond(200, ['success' => true, 'accounts' => $accounts]);