<?php

declare(strict_types=1);

session_start();

header('Content-Type: application/json');

const ACCOUNTS_FILE = __DIR__ . '/../xml/accounts.xml';
const CURRENT_USER_FILE = __DIR__ . '/../xml/current_user.xml';
const ORDERS_FILE = __DIR__ . '/../xml/orders.xml';
const ABOUT_FILE = __DIR__ . '/../xml/about.xml';
const MENU_FILE = __DIR__ . '/../xml/menu.xml';
const ADMIN_EMAIL = 'admin@gmail.com';

function respond(int $statusCode, array $payload): void
{
    http_response_code($statusCode);
    echo json_encode($payload);
    exit;
}

function getJsonInput(): array
{
    $rawInput = file_get_contents('php://input');

    if ($rawInput === false || trim($rawInput) === '') {
        return [];
    }

    $data = json_decode($rawInput, true);

    if (!is_array($data)) {
        respond(400, ['success' => false, 'message' => 'Invalid request body.']);
    }

    return $data;
}

function loadXmlFile(string $filePath, string $rootElement): SimpleXMLElement
{
    if (!file_exists($filePath)) {
        file_put_contents($filePath, sprintf('<?xml version="1.0" encoding="UTF-8"?><%s></%s>', $rootElement, $rootElement), LOCK_EX);
    }

    $xml = simplexml_load_file($filePath);

    if ($xml === false) {
        respond(500, ['success' => false, 'message' => 'Failed to load XML data.']);
    }

    return $xml;
}

function saveXmlFile(SimpleXMLElement $xml, string $filePath): void
{
    $dom = new DOMDocument('1.0', 'UTF-8');
    $dom->preserveWhiteSpace = false;
    $dom->formatOutput = true;
    $domNode = dom_import_simplexml($xml);

    if ($domNode === false) {
        respond(500, ['success' => false, 'message' => 'Failed to prepare XML data.']);
    }

    $domNode = $dom->importNode($domNode, true);
    $dom->appendChild($domNode);

    if ($dom->save($filePath) === false) {
        respond(500, ['success' => false, 'message' => 'Failed to save XML data.']);
    }
}

function normalizeEmail(string $email): string
{
    return strtolower(trim($email));
}

function findUserByEmail(SimpleXMLElement $accountsXml, string $email): ?SimpleXMLElement
{
    foreach ($accountsXml->user as $user) {
        if (normalizeEmail((string) $user->email) === $email) {
            return $user;
        }
    }

    return null;
}

function writeCurrentUserFile(?array $user): void
{
    $xml = new SimpleXMLElement('<?xml version="1.0" encoding="UTF-8"?><currentUser></currentUser>');

    if ($user === null) {
        $xml->addChild('isLoggedIn', 'false');
    } else {
        $xml->addChild('isLoggedIn', 'true');
        $xml->addChild('name', htmlspecialchars($user['name'], ENT_QUOTES | ENT_XML1, 'UTF-8'));
        $xml->addChild('email', htmlspecialchars($user['email'], ENT_QUOTES | ENT_XML1, 'UTF-8'));
        $xml->addChild('loginAt', date(DATE_ATOM));
    }

    saveXmlFile($xml, CURRENT_USER_FILE);
}

function requireAuthenticatedUser(): array
{
    $currentUser = $_SESSION['current_user'] ?? null;

    if ($currentUser === null) {
        respond(401, ['success' => false, 'message' => 'Please log in first.']);
    }

    return $currentUser;
}

function isAdminUser(?array $user): bool
{
    if ($user === null) {
        return false;
    }

    return normalizeEmail((string) ($user['email'] ?? '')) === ADMIN_EMAIL;
}

function requireAdminUser(): array
{
    $currentUser = requireAuthenticatedUser();

    if (!isAdminUser($currentUser)) {
        respond(403, ['success' => false, 'message' => 'Admin access required.']);
    }

    return $currentUser;
}
