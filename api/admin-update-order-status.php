<?php

declare(strict_types=1);

require __DIR__ . '/auth.php';

requireAdminUser();

$data = getJsonInput();
$orderId = trim((string) ($data['orderId'] ?? ''));
$status = trim((string) ($data['status'] ?? ''));

if ($orderId === '' || $status === '') {
    respond(422, ['success' => false, 'message' => 'Order ID and status are required.']);
}

if (!in_array($status, ['active', 'completed'], true)) {
    respond(422, ['success' => false, 'message' => 'Invalid status value.']);
}

$ordersXml = loadXmlFile(ORDERS_FILE, 'orders');
$updated = false;

foreach ($ordersXml->order as $order) {
    if ((string) $order->id === $orderId) {
        $order->status = $status;
        $updated = true;
        break;
    }
}

if (!$updated) {
    respond(404, ['success' => false, 'message' => 'Order not found.']);
}

saveXmlFile($ordersXml, ORDERS_FILE);

respond(200, ['success' => true, 'message' => 'Order status updated.']);
