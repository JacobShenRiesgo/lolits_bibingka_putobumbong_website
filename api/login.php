<?php

declare(strict_types=1);

require __DIR__ . '/auth.php';

$data = getJsonInput();

$email = normalizeEmail((string) ($data['email'] ?? ''));
$password = (string) ($data['password'] ?? '');

if ($email === '' || $password === '') {
    respond(422, ['success' => false, 'message' => 'Email and password are required.']);
}

$accountsXml = loadXmlFile(ACCOUNTS_FILE, 'accounts');
$user = findUserByEmail($accountsXml, $email);

if ($user === null || !password_verify($password, (string) $user->passwordHash)) {
    respond(401, ['success' => false, 'message' => 'Invalid login credentials.']);
}

$currentUser = [
    'name' => (string) $user->name,
    'email' => (string) $user->email,
];

$_SESSION['current_user'] = $currentUser;
writeCurrentUserFile($currentUser);

respond(200, ['success' => true, 'message' => 'Login successful.', 'user' => $currentUser]);