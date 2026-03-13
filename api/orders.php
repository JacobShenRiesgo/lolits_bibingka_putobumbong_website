<?php

declare(strict_types=1);

require __DIR__ . '/auth.php';

function buildOrderArray(SimpleXMLElement $order): array
{
    $items = [];

    foreach ($order->items->item ?? [] as $item) {
        $addons = [];

        foreach ($item->addons->addon ?? [] as $addon) {
            $addons[] = [
                'label' => (string) $addon->label,
                'price' => (float) $addon->price,
            ];
        }

        $items[] = [
            'name' => (string) $item->name,
            'price' => (float) $item->price,
            'basePrice' => (float) ($item->basePrice ?: $item->price),
            'quantity' => (int) ($item->quantity ?: 1),
            'image' => (string) ($item->image ?: ''),
            'addons' => $addons,
        ];
    }

    return [
        'id' => (string) $order->id,
        'customerName' => (string) $order->customerName,
        'customerEmail' => (string) $order->customerEmail,
        'status' => (string) $order->status,
        'createdAt' => (string) $order->createdAt,
        'total' => (float) $order->total,
        'items' => $items,
    ];
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $ordersXml = loadXmlFile(ORDERS_FILE, 'orders');
    $scope = (string) ($_GET['scope'] ?? 'user');
    $currentUser = $_SESSION['current_user'] ?? null;

    if ($currentUser === null) {
        respond(401, ['success' => false, 'message' => 'Please log in first.']);
    }

    if ($scope === 'admin' && !isAdminUser($currentUser)) {
        respond(403, ['success' => false, 'message' => 'Admin access required.']);
    }

    $orders = [];

    foreach ($ordersXml->order as $order) {
        $orderArray = buildOrderArray($order);

        if ($scope === 'admin' || normalizeEmail($orderArray['customerEmail']) === normalizeEmail((string) $currentUser['email'])) {
            $orders[] = $orderArray;
        }
    }

    respond(200, ['success' => true, 'orders' => $orders]);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $currentUser = $_SESSION['current_user'] ?? null;

    if ($currentUser === null) {
        respond(401, ['success' => false, 'message' => 'Please log in first.']);
    }

    $data = getJsonInput();
    $items = $data['items'] ?? [];

    if (!is_array($items) || count($items) === 0) {
        respond(422, ['success' => false, 'message' => 'Cart is empty.']);
    }

    $ordersXml = loadXmlFile(ORDERS_FILE, 'orders');

    $orderNode = $ordersXml->addChild('order');
    $orderNode->addChild('id', htmlspecialchars(uniqid('ORD-'), ENT_QUOTES | ENT_XML1, 'UTF-8'));
    $orderNode->addChild('customerName', htmlspecialchars((string) $currentUser['name'], ENT_QUOTES | ENT_XML1, 'UTF-8'));
    $orderNode->addChild('customerEmail', htmlspecialchars((string) $currentUser['email'], ENT_QUOTES | ENT_XML1, 'UTF-8'));
    $orderNode->addChild('status', 'active');
    $orderNode->addChild('createdAt', date(DATE_ATOM));

    $itemsNode = $orderNode->addChild('items');
    $total = 0.0;

    foreach ($items as $item) {
        if (!is_array($item)) {
            continue;
        }

        $name = trim((string) ($item['name'] ?? ''));
        $price = (float) ($item['price'] ?? 0);
        $basePrice = (float) ($item['basePrice'] ?? $price);
        $quantity = max(1, (int) ($item['quantity'] ?? 1));
        $image = trim((string) ($item['image'] ?? ''));
        $addons = $item['addons'] ?? [];

        if ($name === '' || $price <= 0) {
            continue;
        }

        $itemNode = $itemsNode->addChild('item');
        $itemNode->addChild('name', htmlspecialchars($name, ENT_QUOTES | ENT_XML1, 'UTF-8'));
        $itemNode->addChild('basePrice', (string) $basePrice);
        $itemNode->addChild('price', (string) $price);
        $itemNode->addChild('quantity', (string) $quantity);

        if ($image !== '') {
            $itemNode->addChild('image', htmlspecialchars($image, ENT_QUOTES | ENT_XML1, 'UTF-8'));
        }

        $addonListNode = $itemNode->addChild('addons');

        if (is_array($addons)) {
            foreach ($addons as $addon) {
                if (!is_array($addon)) {
                    continue;
                }

                $label = trim((string) ($addon['label'] ?? ''));
                $addonPrice = (float) ($addon['price'] ?? 0);

                if ($label === '') {
                    continue;
                }

                $addonNode = $addonListNode->addChild('addon');
                $addonNode->addChild('label', htmlspecialchars($label, ENT_QUOTES | ENT_XML1, 'UTF-8'));
                $addonNode->addChild('price', (string) $addonPrice);
            }
        }

        $total += $price * $quantity;
    }

    if ($total <= 0) {
        respond(422, ['success' => false, 'message' => 'No valid cart items found.']);
    }

    $orderNode->addChild('total', (string) $total);

    saveXmlFile($ordersXml, ORDERS_FILE);

    respond(201, ['success' => true, 'message' => 'Order placed successfully.']);
}

respond(405, ['success' => false, 'message' => 'Method not allowed.']);
