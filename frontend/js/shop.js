const PAGE_SIZE = 12;
const grid = document.getElementById("shopProductGrid");
const statusText = document.getElementById("shopStatus");
const pagination = document.getElementById("shopPagination");
let page = 1;
let requestNumber = 0;

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[c]);
}

function money(value) {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: APP_CONFIG.CURRENCY }).format(Number(value || 0));
}

function cartItems() {
    try { return JSON.parse(localStorage.getItem("zimbeva_cart") || "[]"); } catch { return []; }
}

function updateCartCount() {
    document.getElementById("cartCount").textContent = cartItems().reduce((total, item) => total + Number(item.quantity || 0), 0);
}

function card(product) {
    const id = escapeHTML(product.id);
    const name = escapeHTML(product.name || "Unnamed product");
    const image = product.image_url
        ? `<img src="${escapeHTML(product.image_url)}" alt="${name}" loading="lazy">`
        : '<span class="product-placeholder">⚙</span>';
    const stock = Number(product.stock_quantity || 0);
    return `<article class="product-card">
        <div class="product-image"><a href="product.html?id=${encodeURIComponent(product.id)}" aria-label="View ${name}">${image}</a>${product.is_featured ? '<span class="product-badge">FEATURED</span>' : ""}</div>
        <div class="product-info"><span class="product-brand">${escapeHTML(product.brand || "Automotive")}</span>
            <h2 class="product-name"><a href="product.html?id=${encodeURIComponent(product.id)}">${name}</a></h2>
            <p class="product-description">${escapeHTML(product.description || "Quality automotive spare part.")}</p>
            <div class="product-meta"><span class="product-price">${money(product.price)}</span><span class="product-stock ${stock ? "" : "out"}">${stock ? `${stock} available` : "Out of stock"}</span></div>
            <div class="product-actions"><button class="add-cart-btn" data-product-id="${id}" data-stock="${stock}" ${stock < 1 ? "disabled" : ""}>${stock ? "ADD TO CART +" : "OUT OF STOCK"}</button></div>
        </div></article>`;
}

async function loadPage() {
    const currentRequest = ++requestNumber;
    const categoryId = document.getElementById("shopCategory").value;
    const search = document.getElementById("shopSearch").value.trim();
    const params = { page, limit: PAGE_SIZE };
    if (categoryId) params.category_id = categoryId;
    if (search) params.search = search;
    statusText.textContent = "Loading products...";
    pagination.hidden = true;
    document.getElementById("shopEmpty").hidden = true;
    grid.innerHTML = '<div class="loading-card" style="grid-column:1/-1">Loading products...</div>';
    try {
        const result = await API.getProductsPage(params);
        if (currentRequest !== requestNumber) return;
        const products = Array.isArray(result.products) ? result.products : [];
        grid.innerHTML = products.map(card).join("");
        document.getElementById("shopEmpty").hidden = products.length > 0;
        const total = Number(result.total || 0);
        const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
        statusText.textContent = total ? `Showing ${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, total)} of ${total} products` : "No matching products.";
        pagination.hidden = pages <= 1;
        document.getElementById("previousPage").disabled = page <= 1;
        document.getElementById("nextPage").disabled = page >= pages;
        document.getElementById("pageLabel").textContent = `Page ${page} of ${pages}`;
    } catch (error) {
        if (currentRequest !== requestNumber) return;
        grid.innerHTML = `<div class="loading-card" style="grid-column:1/-1"><div><h3>Unable to load products</h3><p>${escapeHTML(error.message || "Check your connection and try again.")}</p><button class="btn btn-outline" id="retryShop" type="button">Try Again</button></div></div>`;
        statusText.textContent = "The catalogue could not be reached.";
        document.getElementById("retryShop").addEventListener("click", loadPage);
    }
}

async function loadCategories() {
    const select = document.getElementById("shopCategory");
    try {
        const categories = await API.getCategories();
        select.innerHTML = '<option value="">All Categories</option>';
        categories.forEach(category => {
            const option = document.createElement("option");
            option.value = category.id;
            option.textContent = category.name;
            select.appendChild(option);
        });
    } catch (error) {
        statusText.textContent = `Categories could not be loaded: ${error.message}`;
    }
}

document.getElementById("shopFilters").addEventListener("submit", event => { event.preventDefault(); page = 1; loadPage(); });
document.getElementById("shopCategory").addEventListener("change", () => { page = 1; loadPage(); });
document.getElementById("previousPage").addEventListener("click", () => { if (page > 1) { page -= 1; loadPage(); } });
document.getElementById("nextPage").addEventListener("click", () => { page += 1; loadPage(); });
grid.addEventListener("click", event => {
    const button = event.target.closest(".add-cart-btn");
    if (!button) return;
    const id = button.dataset.productId;
    const stock = Number(button.dataset.stock || 0);
    const existing = cartItems();
    const row = button.closest(".product-card");
    const product = { id, name: row.querySelector(".product-name").textContent, brand: row.querySelector(".product-brand").textContent, price: Number(row.querySelector(".product-price").textContent.replace(/[^0-9.]/g, "")), image_url: row.querySelector("img")?.src || "" };
    const item = existing.find(entry => String(entry.id) === String(id));
    if (item && Number(item.quantity || 0) >= stock) {
        statusText.textContent = "You have reached the available stock quantity.";
        return;
    }
    if (item) item.quantity = Number(item.quantity || 0) + 1;
    else existing.push({ ...product, quantity: 1 });
    localStorage.setItem("zimbeva_cart", JSON.stringify(existing));
    updateCartCount();
    statusText.textContent = `${product.name} added to your cart.`;
});
document.getElementById("currentYear").textContent = new Date().getFullYear();
document.getElementById("menuToggle").addEventListener("click", () => document.getElementById("mainNav").classList.toggle("show"));
updateCartCount();
loadCategories().then(loadPage);
