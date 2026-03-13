function escapeHtml(value){

return String(value)
.replace(/&/g,"&amp;")
.replace(/</g,"&lt;")
.replace(/>/g,"&gt;")
.replace(/\"/g,"&quot;")
.replace(/'/g,"&#39;");

}


function formatPeso(amount){

return `₱${Number(amount)}`;

}


function normalizeItemNameForImageLookup(name){

return String(name || "")
.trim()
.toLowerCase()
.replace(/\s+x\d+$/i, "");

}


function resolveAdminImagePath(imagePath){

let raw = String(imagePath || "").trim();

if(!raw){
return "";
}

if(/^(https?:)?\/\//i.test(raw) || raw.startsWith("data:") || raw.startsWith("blob:")){
return raw;
}

if(raw.startsWith("/")){
return raw;
}

if(raw.startsWith("../")){
return raw;
}

if(raw.startsWith("./")){
raw = raw.slice(2);
}

if(raw.startsWith("images/") || raw.includes("/")){
return `../${raw}`;
}

return `../images/${raw}`;

}


async function getMenuImageMap(){

try{

let response = await fetch("../api/admin-menu-items.php", {
credentials: "same-origin"
});

let result = await response.json();

if(!response.ok || !result.success || !Array.isArray(result.items)){
return new Map();
}

let imageMap = new Map();

result.items.forEach(item => {

let key = normalizeItemNameForImageLookup(item.name);

if(key && item.image){
imageMap.set(key, item.image);
}

});

return imageMap;

}catch(error){

return new Map();

}

}


async function postAdminRequest(url, payload){

let response = await fetch(url, {
method: "POST",
headers: {
"Content-Type": "application/json"
},
credentials: "same-origin",
body: JSON.stringify(payload)
});

let result = await response.json();

if(!response.ok || !result.success){
throw new Error(result.message || "Request failed.");
}

return result;

}


async function loadAccounts(){

let accountsList = document.getElementById("accountsList");

if(!accountsList){
return;
}

accountsList.innerHTML = "<p>Loading accounts...</p>";

try{

let response = await fetch("../api/admin-accounts.php", {
credentials: "same-origin"
});

let result = await response.json();

if(!response.ok || !result.success){
throw new Error(result.message || "Failed to load accounts.");
}

if(!result.accounts.length){
accountsList.innerHTML = "<p>No accounts found.</p>";
return;
}

let rows = "";

result.accounts.forEach((account, index) => {
rows += `
<tr>
<td>${index + 1}</td>
<td>${escapeHtml(account.name)}</td>
<td>${escapeHtml(account.email)}</td>
<td>${escapeHtml(account.createdAt)}</td>
<td><button type="button" class="adminDeleteBtn" data-email="${escapeHtml(account.email)}">Delete</button></td>
</tr>
`;
});

accountsList.innerHTML = `
<table class="accountsTable">
<thead>
<tr>
<th>#</th>
<th>Name</th>
<th>Email</th>
<th>Created At</th>
<th>Action</th>
</tr>
</thead>
<tbody>
${rows}
</tbody>
</table>
`;

let deleteButtons = accountsList.querySelectorAll(".adminDeleteBtn");

deleteButtons.forEach(button => {

button.addEventListener("click", async () => {

let email = button.getAttribute("data-email") || "";

if(!email){
return;
}

if(!window.confirm(`Delete account for ${email}?`)){
return;
}

try{
await postAdminRequest("../api/admin-delete-account.php", {email});
await loadAccounts();
}catch(error){
alert(error.message);
}

});

});

}catch(error){

accountsList.innerHTML = `<p class="adminError">${escapeHtml(error.message)}</p>`;

}

}


async function loadAdminInventory(){

let inventoryContainer = document.getElementById("adminInventoryList");

if(!inventoryContainer){
return;
}

inventoryContainer.innerHTML = "<p>Loading menu items...</p>";

try{

let response = await fetch("../api/admin-menu-items.php", {
credentials: "same-origin"
});

let result = await response.json();

if(!response.ok || !result.success){
throw new Error(result.message || "Failed to load menu items.");
}

if(!result.items.length){
inventoryContainer.innerHTML = "<p>No menu items found.</p>";
return;
}

let output = "";

result.items.forEach(item => {

let isAvailable = item.availability !== "out_of_stock";
let nextAvailability = isAvailable ? "out_of_stock" : "available";
let actionLabel = isAvailable ? "Mark Out of Stock" : "Mark Available";
let statusLabel = isAvailable ? "Available" : "Out of Stock";

output += `
<div class="adminInventoryItem">
<h3>${escapeHtml(item.name)}</h3>
<p>Category: ${escapeHtml(item.category)}</p>
<p>Price: ${formatPeso(item.price)}</p>
<p>Status: <span class="adminStatus ${isAvailable ? "adminStatusActive" : "adminStatusCompleted"}">${statusLabel}</span></p>
<button type="button" class="adminInventoryToggle" data-name="${escapeHtml(item.name)}" data-availability="${nextAvailability}">${actionLabel}</button>
</div>
`;

});

inventoryContainer.innerHTML = output;

let toggleButtons = inventoryContainer.querySelectorAll(".adminInventoryToggle");

toggleButtons.forEach(button => {

button.addEventListener("click", async () => {

let name = button.getAttribute("data-name") || "";
let availability = button.getAttribute("data-availability") || "";

if(!name || !availability){
return;
}

try{
await postAdminRequest("../api/admin-update-menu-availability.php", {name, availability});
await loadAdminInventory();
}catch(error){
alert(error.message);
}

});

});

}catch(error){

inventoryContainer.innerHTML = `<p class="adminError">${escapeHtml(error.message)}</p>`;

}

}


function renderAdminOrderCards(container, orders, emptyLabel, actionButtonLabel, actionStatus){

if(!container){
return;
}

if(!orders.length){
container.innerHTML = `<p>${emptyLabel}</p>`;
return;
}

let output = "";

orders.forEach(order => {

let itemRows = order.items.map(item => {

let quantity = Math.max(1, Math.floor(Number(item.quantity) || 1));
let lineTotal = Number(item.price) * quantity;
let addonSummary = "";

if(item.addons && item.addons.length){
addonSummary = `<p class="orderItemAddons">Add-ons: ${item.addons.map(addon => `${escapeHtml(addon.label)} (+${formatPeso(addon.price)})`).join(", ")}</p>`;
}

let resolvedImage = resolveAdminImagePath(item.image);
let imageMarkup = resolvedImage
? `<img src="${escapeHtml(resolvedImage)}" alt="${escapeHtml(item.name)}" class="orderItemImage">`
: `<div class="orderItemImage orderItemImagePlaceholder">No image</div>`;

return `
<div class="orderItemRow">
${imageMarkup}
<div class="orderItemDetails">
<p><strong>${escapeHtml(item.name)}</strong></p>
<p>Quantity: ${quantity}</p>
<p>Unit Price: ${formatPeso(item.price)}</p>
<p>Line Total: ${formatPeso(lineTotal)}</p>
${addonSummary}
</div>
</div>
`;

}).join("");

output += `
<div class="adminOrderCard">
<p><strong>Order ID:</strong> ${escapeHtml(order.id)}</p>
<p><strong>Customer:</strong> ${escapeHtml(order.customerName)} (${escapeHtml(order.customerEmail)})</p>
<p><strong>Created At:</strong> ${escapeHtml(order.createdAt)}</p>
<p><strong>Items:</strong></p>
<div class="orderItemList">${itemRows || "<p>None</p>"}</div>
<p><strong>Total:</strong> ${formatPeso(order.total)}</p>
<button type="button" class="adminOrderAction" data-order-id="${escapeHtml(order.id)}" data-status="${actionStatus}">${actionButtonLabel}</button>
</div>
`;

});

container.innerHTML = output;

let actionButtons = container.querySelectorAll(".adminOrderAction");

actionButtons.forEach(button => {

button.addEventListener("click", async () => {

let orderId = button.getAttribute("data-order-id") || "";
let status = button.getAttribute("data-status") || "";

if(!orderId || !status){
return;
}

try{
await postAdminRequest("../api/admin-update-order-status.php", {orderId, status});
await loadAdminOrders();
}catch(error){
alert(error.message);
}

});

});

}


async function loadAdminOrders(){

let activeContainer = document.getElementById("adminActiveOrders");
let completedContainer = document.getElementById("adminCompletedOrders");

if(!activeContainer || !completedContainer){
return;
}

activeContainer.innerHTML = "<p>Loading orders...</p>";
completedContainer.innerHTML = "<p>Loading orders...</p>";

try{

let menuImageMap = await getMenuImageMap();

let response = await fetch("../api/orders.php?scope=admin", {
credentials: "same-origin"
});

let result = await response.json();

if(!response.ok || !result.success){
throw new Error(result.message || "Failed to load orders.");
}

let ordersWithImages = result.orders.map(order => ({
...order,
items: (order.items || []).map(item => ({
...item,
image: menuImageMap.get(normalizeItemNameForImageLookup(item.name)) || item.image || ""
}))
}));

let activeOrders = ordersWithImages.filter(order => order.status !== "completed");
let completedOrders = ordersWithImages.filter(order => order.status === "completed");

renderAdminOrderCards(activeContainer, activeOrders, "No active orders.", "Mark Completed", "completed");
renderAdminOrderCards(completedContainer, completedOrders, "No completed orders.", "Move to Active", "active");

}catch(error){

let message = `<p class="adminError">${escapeHtml(error.message)}</p>`;
activeContainer.innerHTML = message;
completedContainer.innerHTML = message;

}

}


async function loadAboutEditor(){

let aboutForm = document.getElementById("aboutForm");

if(!aboutForm){
return;
}

let introInput = document.getElementById("aboutIntro");
let visitAddressInput = document.getElementById("aboutVisitAddress");
let visitLinkInput = document.getElementById("aboutVisitLink");
let phoneInput = document.getElementById("aboutPhone");
let emailInput = document.getElementById("aboutEmail");
let imagePathInput = document.getElementById("aboutImagePath");
let messageElement = document.getElementById("aboutMessage");

if(!introInput || !visitAddressInput || !visitLinkInput || !phoneInput || !emailInput || !imagePathInput){
return;
}

try{

let response = await fetch("../api/about.php", {
credentials: "same-origin"
});

let result = await response.json();

if(!response.ok || !result.success){
throw new Error(result.message || "Failed to load About Us.");
}

introInput.value = result.about.intro || "";
visitAddressInput.value = result.about.visitAddress || "";
visitLinkInput.value = result.about.visitLink || "";
phoneInput.value = result.about.phone || "";
emailInput.value = result.about.email || "";
imagePathInput.value = result.about.imagePath || "";

}catch(error){

if(messageElement){
messageElement.textContent = error.message;
messageElement.className = "formMessage formMessageError";
}

}

aboutForm.addEventListener("submit", async e => {

e.preventDefault();

if(messageElement){
messageElement.textContent = "Saving...";
messageElement.className = "formMessage";
}

try{

let payload = {
intro: introInput.value.trim(),
visitAddress: visitAddressInput.value.trim(),
visitLink: visitLinkInput.value.trim(),
phone: phoneInput.value.trim(),
email: emailInput.value.trim(),
imagePath: imagePathInput.value.trim()
};

let result = await postAdminRequest("../api/about.php", payload);

if(messageElement){
messageElement.textContent = result.message || "About Us updated.";
messageElement.className = "formMessage";
}

}catch(error){

if(messageElement){
messageElement.textContent = error.message;
messageElement.className = "formMessage formMessageError";
}

}

});

}


loadAccounts();
loadAdminInventory();
loadAdminOrders();
loadAboutEditor();