<?php

declare(strict_types=1);

require __DIR__ . '/auth.php';

$data = getJsonInput();

$name = trim((string) ($data['name'] ?? ''));
$email = normalizeEmail((string) ($data['email'] ?? ''));
$password = (string) ($data['password'] ?? '');

if ($name === '' || $email === '' || $password === '') {
    respond(422, ['success' => false, 'message' => 'All fields are required.']);
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond(422, ['success' => false, 'message' => 'Please enter a valid email address.']);
}

$accountsXml = loadXmlFile(ACCOUNTS_FILE, 'accounts');

if (findUserByEmail($accountsXml, $email) !== null) {
    respond(409, ['success' => false, 'message' => 'An account with that email already exists.']);
}

$user = $accountsXml->addChild('user');
$user->addChild('name', htmlspecialchars($name, ENT_QUOTES | ENT_XML1, 'UTF-8'));
$user->addChild('email', htmlspecialchars($email, ENT_QUOTES | ENT_XML1, 'UTF-8'));
$user->addChild('passwordHash', htmlspecialchars(password_hash($password, PASSWORD_DEFAULT), ENT_QUOTES | ENT_XML1, 'UTF-8'));
$user->addChild('createdAt', date(DATE_ATOM));

saveXmlFile($accountsXml, ACCOUNTS_FILE);

respond(201, ['success' => true, 'message' => 'Account created successfully.']);