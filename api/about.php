<?php

declare(strict_types=1);

require __DIR__ . '/auth.php';

function getAboutDefaults(): array
{
    return [
        'intro' => "We'd love to hear from you.",
        'visitAddress' => 'Dr. Alejos Street cor. N.S. Amoranto, Barangay Paang Bundok, Quezon City',
        'visitLink' => "https://www.google.com/maps/place/Lolit's+Special+Bibingka/@14.6274962,120.9919691,18z/data=!3m1!4b1!4m6!3m5!1s0x3397b7eb53b76267:0xec57ff1b48bb2b5d!8m2!3d14.6274944!4d120.9928814!16s%2Fg%2F11h4dl1wqs!5m1!1e1?entry=ttu&g_ep=EgoyMDI2MDMxMC4wIKXMDSoASAFQAw%3D%3D",
        'phone' => '0915 009 8995',
        'email' => 'lolitspecialbibingka@gmail.com',
        'imagePath' => 'images/contact-map.png',
    ];
}

function getAboutPayload(SimpleXMLElement $aboutXml): array
{
    $defaults = getAboutDefaults();

    return [
        'intro' => (string) ($aboutXml->intro ?: $defaults['intro']),
        'visitAddress' => (string) ($aboutXml->visitAddress ?: $defaults['visitAddress']),
        'visitLink' => (string) ($aboutXml->visitLink ?: $defaults['visitLink']),
        'phone' => (string) ($aboutXml->phone ?: $defaults['phone']),
        'email' => (string) ($aboutXml->email ?: $defaults['email']),
        'imagePath' => (string) ($aboutXml->imagePath ?: $defaults['imagePath']),
    ];
}

$aboutXml = loadXmlFile(ABOUT_FILE, 'about');

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    respond(200, ['success' => true, 'about' => getAboutPayload($aboutXml)]);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    requireAdminUser();

    $data = getJsonInput();
    $defaults = getAboutDefaults();

    $intro = trim((string) ($data['intro'] ?? $defaults['intro']));
    $visitAddress = trim((string) ($data['visitAddress'] ?? $defaults['visitAddress']));
    $visitLink = trim((string) ($data['visitLink'] ?? $defaults['visitLink']));
    $phone = trim((string) ($data['phone'] ?? $defaults['phone']));
    $email = normalizeEmail((string) ($data['email'] ?? $defaults['email']));
    $imagePath = trim((string) ($data['imagePath'] ?? $defaults['imagePath']));

    if ($intro === '' || $visitAddress === '' || $visitLink === '' || $phone === '' || $email === '' || $imagePath === '') {
        respond(422, ['success' => false, 'message' => 'All About Us fields are required.']);
    }

    unset($aboutXml->intro, $aboutXml->visitAddress, $aboutXml->visitLink, $aboutXml->phone, $aboutXml->email, $aboutXml->imagePath);

    $aboutXml->addChild('intro', htmlspecialchars($intro, ENT_QUOTES | ENT_XML1, 'UTF-8'));
    $aboutXml->addChild('visitAddress', htmlspecialchars($visitAddress, ENT_QUOTES | ENT_XML1, 'UTF-8'));
    $aboutXml->addChild('visitLink', htmlspecialchars($visitLink, ENT_QUOTES | ENT_XML1, 'UTF-8'));
    $aboutXml->addChild('phone', htmlspecialchars($phone, ENT_QUOTES | ENT_XML1, 'UTF-8'));
    $aboutXml->addChild('email', htmlspecialchars($email, ENT_QUOTES | ENT_XML1, 'UTF-8'));
    $aboutXml->addChild('imagePath', htmlspecialchars($imagePath, ENT_QUOTES | ENT_XML1, 'UTF-8'));

    saveXmlFile($aboutXml, ABOUT_FILE);

    respond(200, ['success' => true, 'message' => 'About Us updated successfully.', 'about' => getAboutPayload($aboutXml)]);
}

respond(405, ['success' => false, 'message' => 'Method not allowed.']);
