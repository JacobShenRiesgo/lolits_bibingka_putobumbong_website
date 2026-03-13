<?php

declare(strict_types=1);

require __DIR__ . '/auth.php';

requireAdminUser();

$menuXml = loadXmlFile(MENU_FILE, 'menu');
$items = [];

foreach ($menuXml->item as $item) {
    $items[] = [
        'name' => (string) $item->name,
        'category' => (string) $item->category,
        'price' => (string) $item->price,
        'image' => (string) ($item->image ?: ''),
        'availability' => (string) ($item->availability ?: 'available'),
    ];
}

respond(200, ['success' => true, 'items' => $items]);
