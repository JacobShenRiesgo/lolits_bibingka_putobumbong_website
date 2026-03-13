async function postAuthRequest(url, payload){

let response;

try{

response = await fetch(url, {
method: "POST",
headers: {
"Content-Type": "application/json"
},
credentials: "same-origin",
body: JSON.stringify(payload)
});

}catch(error){

throw new Error("Could not reach the PHP backend. Run the project through a PHP server.");

}

let result = await response.json();

if(!response.ok || !result.success){
throw new Error(result.message || "Request failed.");
}

return result;

}


async function getCurrentUser(){

try{

let response = await fetch("api/current-user.php", {
credentials: "same-origin"
});

let result = await response.json();

if(!response.ok || !result.success || !result.loggedIn){
return null;
}

return result.user;

}catch(error){

console.error(error);
return null;

}

}


function getGreetingByTime(){

let hour = new Date().getHours();

if(hour < 12){
return "Good morning";
}

if(hour < 18){
return "Good afternoon";
}

return "Good evening";

}


function formatPeso(amount){

return `₱${Number(amount)}`;

}


const ADMIN_EMAIL = "admin@gmail.com";


function updateHeaderGreeting(user){

let header = document.querySelector("header");

if(!header){
return;
}

let logo = header.querySelector("img");
let nav = header.querySelector("nav");

if(!logo || !nav){
return;
}

let brandBlock = header.querySelector(".brandBlock");

if(!brandBlock){
brandBlock = document.createElement("div");
brandBlock.className = "brandBlock";
header.insertBefore(brandBlock, nav);
brandBlock.appendChild(logo);
}

let greeting = brandBlock.querySelector(".userGreeting");

if(!greeting){
greeting = document.createElement("p");
greeting.className = "userGreeting";
brandBlock.appendChild(greeting);
}

if(user){
greeting.textContent = `${getGreetingByTime()}, ${user.name}!`;
greeting.style.display = "block";
} else {
greeting.textContent = "";
greeting.style.display = "none";
}

}


async function logoutUser(e){

e.preventDefault();

try{

let result = await postAuthRequest("api/logout.php", {});

window.location.href = "login.html";

}catch(error){

alert(error.message);

}

}


function updateAuthNavigation(user){

let nav = document.querySelector("header nav");

if(!nav){
return;
}

let loginLink = nav.querySelector('a[href="login.html"]');
let registerLink = nav.querySelector('a[href="register.html"]');
let logoutLink = nav.querySelector('a[data-auth-link="logout"]');
let adminLink = nav.querySelector('a[href="admin/accounts.html"]');
let isAdmin = !!(user && String(user.email || "").toLowerCase() === ADMIN_EMAIL);

if(adminLink){
adminLink.style.display = isAdmin ? "inline" : "none";
}

if(user){

if(loginLink){
loginLink.style.display = "none";
}

if(registerLink){
registerLink.style.display = "none";
}

if(!logoutLink){
logoutLink = document.createElement("a");
logoutLink.href = "#";
logoutLink.textContent = "Logout";
logoutLink.setAttribute("data-auth-link", "logout");
logoutLink.addEventListener("click", logoutUser);
nav.appendChild(logoutLink);
}

} else {

if(loginLink){
loginLink.style.display = "inline";
}

if(registerLink){
registerLink.style.display = "inline";
}

if(logoutLink){
logoutLink.remove();
}

}

}


function protectPrivatePages(user){

let currentPage = window.location.pathname.split("/").pop();
let protectedPages = ["cart.html", "orders.html"];

if(protectedPages.indexOf(currentPage) !== -1 && !user){
alert("Please log in first.");
window.location.href = "login.html";
}

}


async function initializeAuthUi(){

let user = await getCurrentUser();

updateHeaderGreeting(user);
updateAuthNavigation(user);
protectPrivatePages(user);

if(document.body){
document.body.classList.remove("authPending");
}

}


initializeAuthUi();


async function registerUser(e){

e.preventDefault();

let name = document.getElementById("name").value.trim();
let email = document.getElementById("email").value.trim().toLowerCase();
let password = document.getElementById("password").value;

try{

let result = await postAuthRequest("api/register.php", {name, email, password});

alert(result.message);
window.location.href = "login.html";

}catch(error){

alert(error.message);

}

}


async function loginUser(e){

e.preventDefault();

let email = document.getElementById("loginEmail").value.trim().toLowerCase();
let password = document.getElementById("loginPassword").value;
let loginErrorMessage = document.getElementById("loginErrorMessage");

if(loginErrorMessage){
loginErrorMessage.textContent = "";
}

try{

let result = await postAuthRequest("api/login.php", {email, password});

window.location.href = "index.html";

}catch(error){

if(loginErrorMessage){
loginErrorMessage.textContent = error.message;
} else {
alert(error.message);
}

}

}


let registerForm = document.getElementById("registerForm");

if(registerForm){
registerForm.addEventListener("submit", registerUser);
}


let loginForm = document.getElementById("loginForm");

if(loginForm){
loginForm.addEventListener("submit", loginUser);
}


function setupPasswordToggle(){

let passwordInput = document.getElementById("loginPassword");
let toggleButton = document.getElementById("loginPasswordToggle");

if(!passwordInput || !toggleButton){
return;
}

toggleButton.addEventListener("click", () => {

let showingPassword = passwordInput.type === "text";
passwordInput.type = showingPassword ? "password" : "text";
toggleButton.setAttribute("aria-label", showingPassword ? "Show password" : "Hide password");

});

}


setupPasswordToggle();


function escapeHtml(value){

return String(value)
.replace(/&/g,"&amp;")
.replace(/</g,"&lt;")
.replace(/>/g,"&gt;")
.replace(/\"/g,"&quot;")
.replace(/'/g,"&#39;");

}


function normalizeItemNameForImageLookup(name){

return String(name || "")
.trim()
.toLowerCase()
.replace(/\s+x\d+$/i, "");

}


async function getMenuImageMapFromXml(){

try{

let response = await fetch("xml/menu.xml");

if(!response.ok){
return new Map();
}

let xmlText = await response.text();
let parser = new DOMParser();
let xml = parser.parseFromString(xmlText,"text/xml");
let itemNodes = xml.getElementsByTagName("item");
let imageMap = new Map();

for(let i=0;i<itemNodes.length;i++){

let nameNode = itemNodes[i].getElementsByTagName("name")[0];
let imageNode = itemNodes[i].getElementsByTagName("image")[0];
let itemName = nameNode ? nameNode.textContent : "";
let imagePath = imageNode ? imageNode.textContent : "";
let key = normalizeItemNameForImageLookup(itemName);

if(key && imagePath){
imageMap.set(key, imagePath);
}

}

return imageMap;

}catch(error){

return new Map();

}

}


fetch("xml/menu.xml")
.then(res => res.text())
.then(data => {

let parser = new DOMParser();
let xml = parser.parseFromString(data,"text/xml");

let items = xml.getElementsByTagName("item");

let output="";

let categories = [];

for(let i=0;i<items.length;i++){

let name = items[i].getElementsByTagName("name")[0].textContent;
let safeNameForOnClick = name.replace(/'/g,"\\'");
let price = items[i].getElementsByTagName("price")[0].textContent;

let descriptionNode = items[i].getElementsByTagName("description")[0];
let description = descriptionNode ? descriptionNode.textContent : "";

let categoryNode = items[i].getElementsByTagName("category")[0];
let category = categoryNode ? categoryNode.textContent : "Others";

let availabilityNode = items[i].getElementsByTagName("availability")[0];
let availability = availabilityNode ? availabilityNode.textContent.trim().toLowerCase() : "available";
let isOutOfStock = availability === "out_of_stock";

let imageNode = items[i].getElementsByTagName("image")[0];
let image = imageNode ? imageNode.textContent : "";
let addonNodes = items[i].getElementsByTagName("addons")[0]?.getElementsByTagName("addon") || [];
let addonMarkup = "";

if(addonNodes.length){
let addonOptions = "";

for(let j=0;j<addonNodes.length;j++){
let addonLabel = addonNodes[j].getElementsByTagName("label")[0].textContent;
let addonPrice = addonNodes[j].getElementsByTagName("price")[0].textContent;

addonOptions += `
<label class="menuAddonOption">
<input type="checkbox" value="${addonLabel}" data-addon-price="${addonPrice}" ${isOutOfStock ? "disabled" : ""}>
<span>${addonLabel} - ${formatPeso(addonPrice)}</span>
</label>
`;
}

addonMarkup = `
<div class="menuAddons">
<h4>Add-ons</h4>
${addonOptions}
</div>
`;
}

if(categories.indexOf(category) === -1){
categories.push(category);
}

output += `
<div class="menuCard ${isOutOfStock ? "menuCardOutOfStock" : ""}" data-category="${category}">

${image ? `<img src="${image}" alt="${name}" class="menuImage">` : ""}

<h3>${name}</h3>
<p class="menuPrice" data-base-price="${price}">${formatPeso(price)}</p>
<p class="menuCategory">Category: ${category}</p>
<p class="menuDescription">${description}</p>
${isOutOfStock ? '<p class="menuOutOfStock">Out of Stock</p>' : ""}
${addonMarkup}

<button type="button" ${isOutOfStock ? "disabled" : ""} onclick="addToCart(this, '${safeNameForOnClick}', ${price})">
${isOutOfStock ? "Out of Stock" : "Add to Cart"}
</button>

</div>
`;

}

if(document.getElementById("menuDisplay"))
document.getElementById("menuDisplay").innerHTML = output;

if(document.getElementById("categoryFilters")){

let filterHTML = "";

filterHTML += `<button type="button" data-category="all">All</button>`;

for(let i=0;i<categories.length;i++){
filterHTML += `<button type="button" data-category="${categories[i]}">${categories[i]}</button>`;
}

document.getElementById("categoryFilters").innerHTML = filterHTML;

let buttons = document.querySelectorAll("#categoryFilters button");
let cards = document.getElementsByClassName("menuCard");

buttons.forEach(btn =>{

btn.addEventListener("click", () =>{

let selected = btn.getAttribute("data-category");

for(let i=0;i<cards.length;i++){

let cardCategory = cards[i].getAttribute("data-category");

if(selected === "all" || cardCategory === selected){
cards[i].style.display = "block";
}else{
cards[i].style.display = "none";
}

}

});

});

}

let addonInputs = document.querySelectorAll(".menuAddonOption input");

addonInputs.forEach(input => {

input.addEventListener("change", () => {

let card = input.closest(".menuCard");

if(!card){
return;
}

let priceElement = card.querySelector(".menuPrice");

if(!priceElement){
return;
}

let basePrice = Number(priceElement.getAttribute("data-base-price") || 0);
let updatedPrice = basePrice;
let selectedAddonInputs = card.querySelectorAll(".menuAddonOption input:checked");

selectedAddonInputs.forEach(selectedInput => {
updatedPrice += Number(selectedInput.getAttribute("data-addon-price") || 0);
});

priceElement.textContent = formatPeso(updatedPrice);

});

});

});


function addToCart(button,name,price){

if(button && button.disabled){
return;
}

let cart = getStoredCartItems();
let card = button ? button.closest(".menuCard") : null;
let selectedAddons = [];
let finalPrice = Number(price);
let imageSrc = "";

if(card){
let addonInputs = card.querySelectorAll(".menuAddonOption input:checked");
let imageElement = card.querySelector(".menuImage");

if(imageElement){
imageSrc = imageElement.getAttribute("src") || "";
}

addonInputs.forEach(input => {
let addonPrice = Number(input.getAttribute("data-addon-price") || 0);

selectedAddons.push({
label: input.value,
price: addonPrice
});

finalPrice += addonPrice;
});
}

let newItem = {
name,
basePrice: Number(price),
price: finalPrice,
addons: selectedAddons,
image: imageSrc,
quantity: 1
};

let existingIndex = cart.findIndex(item => getCartItemKey(item) === getCartItemKey(newItem));

if(existingIndex !== -1){
cart[existingIndex].quantity += 1;

if(!cart[existingIndex].image && imageSrc){
cart[existingIndex].image = imageSrc;
}
} else {
cart.push(newItem);
}

saveCartItems(cart);

alert("Added to cart");

}


function getStoredCartItems(){

let parsedItems = [];

try{

let savedCart = JSON.parse(localStorage.getItem("cart")) || [];

if(Array.isArray(savedCart)){
parsedItems = savedCart;
}

}catch(error){

parsedItems = [];

}

return parsedItems.map(item => {

let normalizedAddons = Array.isArray(item.addons)
? item.addons.map(addon => ({
label: String(addon.label || ""),
price: Number(addon.price || 0)
}))
: [];

let normalizedPrice = Number(item.price || 0);
let normalizedBasePrice = Number(item.basePrice || normalizedPrice);
let normalizedQuantity = Math.max(1, Math.floor(Number(item.quantity) || 1));

return {
name: String(item.name || ""),
basePrice: normalizedBasePrice,
price: normalizedPrice,
addons: normalizedAddons,
image: typeof item.image === "string" ? item.image : "",
quantity: normalizedQuantity
};

});

}


function saveCartItems(cartItems){

localStorage.setItem("cart",JSON.stringify(cartItems));

}


function getCartItemKey(item){

let addonKey = (item.addons || [])
.map(addon => `${addon.label}:${Number(addon.price)}`)
.join("|");

return `${item.name}|${Number(item.basePrice)}|${Number(item.price)}|${addonKey}`;

}


function renderCart(){

let cartItems = getStoredCartItems();
let cartContainer = document.getElementById("cartItems");

if(!cartContainer){
return;
}

if(!cartItems.length){
cartContainer.innerHTML = "<p>Your cart is empty.</p>";
return;
}

let cartHTML="";
let cartGrandTotal = 0;

cartItems.forEach((item, index) =>{

let quantity = Math.max(1, Math.floor(Number(item.quantity) || 1));
let lineTotal = Number(item.price) * quantity;
cartGrandTotal += lineTotal;

let addonSummary = "";

if(item.addons && item.addons.length){
addonSummary = `<div class="menuAddonSummary">Add-ons: ${item.addons.map(addon => `${escapeHtml(addon.label)} (+${formatPeso(addon.price)})`).join(", ")}</div>`;
}

let imageMarkup = item.image
? `<img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" class="cartItemImage">`
: `<div class="cartItemImage cartItemImagePlaceholder">No image</div>`;

cartHTML += `
<div class="cartItemCard">
${imageMarkup}
<div class="cartItemDetails">
<p><strong>${escapeHtml(item.name)}</strong></p>
<p>Unit Price: ${formatPeso(item.price)}</p>
${addonSummary}
<label class="cartQtyLabel">
Quantity
<input type="number" min="1" step="1" class="cartQtyInput" data-index="${index}" value="${quantity}">
</label>
<p class="cartLineTotal">Line Total: ${formatPeso(lineTotal)}</p>
</div>
</div>
`;

});

cartHTML += `<p class="cartGrandTotal"><strong>Total: ${formatPeso(cartGrandTotal)}</strong></p>`;

cartContainer.innerHTML = cartHTML;

let quantityInputs = cartContainer.querySelectorAll(".cartQtyInput");

quantityInputs.forEach(input => {

input.addEventListener("change", () => {

let index = Number(input.getAttribute("data-index"));

if(!Number.isInteger(index) || !cartItems[index]){
return;
}

let nextQuantity = Math.max(1, Math.floor(Number(input.value) || 1));
cartItems[index].quantity = nextQuantity;
saveCartItems(cartItems);
renderCart();

});

});

}


async function checkout(){

let cartItems = getStoredCartItems();

if(!cartItems.length){
alert("Your cart is empty.");
return;
}

let checkoutItems = cartItems.map(item => {

let quantity = Math.max(1, Math.floor(Number(item.quantity) || 1));

return {
name: item.name,
basePrice: Number(item.basePrice),
price: Number(item.price),
quantity,
image: item.image || "",
addons: item.addons || []
};

});

try{

let result = await postAuthRequest("api/orders.php", {items: checkoutItems});

alert(result.message || "Order placed successfully!");

localStorage.removeItem("cart");

location.reload();

}catch(error){

alert(error.message);

}

}


async function loadUserOrders(){

let orderList = document.getElementById("orderList");

if(!orderList){
return;
}

orderList.innerHTML = "<p>Loading your orders...</p>";

try{

let menuImageMap = await getMenuImageMapFromXml();

let response = await fetch("api/orders.php", {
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

if(!ordersWithImages.length){
orderList.innerHTML = "<p>You have no orders yet.</p>";
return;
}

let output = "";

ordersWithImages.forEach(order => {

let itemRows = order.items.map(item => {

let quantity = Math.max(1, Math.floor(Number(item.quantity) || 1));
let lineTotal = Number(item.price) * quantity;
let addonSummary = "";

if(item.addons && item.addons.length){
addonSummary = `<p class="orderItemAddons">Add-ons: ${item.addons.map(addon => `${escapeHtml(addon.label)} (+${formatPeso(addon.price)})`).join(", ")}</p>`;
}

let imageMarkup = item.image
? `<img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" class="orderItemImage">`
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
<p><strong>Status:</strong> <span class="adminStatus ${order.status === "completed" ? "adminStatusCompleted" : "adminStatusActive"}">${escapeHtml(order.status)}</span></p>
<p><strong>Date:</strong> ${escapeHtml(order.createdAt)}</p>
<p><strong>Items:</strong></p>
<div class="orderItemList">${itemRows || "<p>None</p>"}</div>
<p><strong>Total:</strong> ${formatPeso(order.total)}</p>
</div>
`;

});

orderList.innerHTML = output;

}catch(error){

orderList.innerHTML = `<p class="adminError">${escapeHtml(error.message)}</p>`;

}

}


let slideIndex = 0;

function showSlides(){

let slides = document.getElementsByClassName("slide");

if(!slides.length){
return;
}

for(let i=0;i<slides.length;i++){
slides[i].style.display="none";
}

slideIndex++;

if(slideIndex > slides.length){
slideIndex = 1;
}

slides[slideIndex-1].style.display="block";

setTimeout(showSlides,3000);
}

if(document.getElementsByClassName("slide").length){
showSlides();
}


fetch("xml/announcements.xml")
.then(res => res.text())
.then(data => {

let parser = new DOMParser();
let xml = parser.parseFromString(data,"text/xml");

let anns = xml.getElementsByTagName("announcement");

let output = "";

for(let i=0;i<anns.length;i++){

let title = anns[i].getElementsByTagName("title")[0].textContent;
let message = anns[i].getElementsByTagName("message")[0].textContent;

output += `
<div class="announcementItem">
<h3>${title}</h3>
<p>${message}</p>
</div>
`;

}

if(document.getElementById("announcements"))
document.getElementById("announcements").innerHTML = output;

});


async function loadContactInfo(){

let intro = document.getElementById("contactIntro");

if(!intro){
return;
}

let emailText = document.getElementById("contactEmailText");
let phoneText = document.getElementById("contactPhoneText");
let visitLink = document.getElementById("contactVisitLink");
let mapImage = document.getElementById("contactMapImage");

if(!emailText || !phoneText || !visitLink || !mapImage){
return;
}

try{

let response = await fetch("api/about.php", {
credentials: "same-origin"
});

let result = await response.json();

if(!response.ok || !result.success){
throw new Error(result.message || "Failed to load contact details.");
}

let about = result.about;

intro.textContent = about.intro;

emailText.textContent = about.email;

phoneText.textContent = about.phone;

visitLink.textContent = about.visitAddress;
visitLink.href = about.visitLink;

mapImage.src = about.imagePath;

}catch(error){

console.error(error);

}

}


renderCart();
loadUserOrders();
loadContactInfo();