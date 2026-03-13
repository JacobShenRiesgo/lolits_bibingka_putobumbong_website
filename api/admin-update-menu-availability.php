<?php

declare(strict_types=1);

require __DIR__ . '/auth.php';

requireAdminUser();

$data = getJsonInput();
$itemName = trim((string) ($data['name'] ?? ''));
$availability = trim((string) ($data['availability'] ?? ''));

if ($itemName === '' || $availability === '') {
    respond(422, ['success' => false, 'message' => 'Name and availability are required.']);
}

if (!in_array($availability, ['available', 'out_of_stock'], true)) {
    respond(422, ['success' => false, 'message' => 'Invalid availability value.']);
}

$menuXml = loadXmlFile(MENU_FILE, 'menu');
$updated = false;

foreach ($menuXml->item as $item) {
    if ((string) $item->name === $itemName) {
        $item->availability = $availability;
        $updated = true;
        break;
    }
}

if (!$updated) {
    respond(404, ['success' => false, 'message' => 'Menu item not found.']);
}

saveXmlFile($menuXml, MENU_FILE);

respond(200, ['success' => true, 'message' => 'Availability updated.']);
