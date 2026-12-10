const detail = document.getElementById("productDetail");
const productId = new URLSearchParams(location.search).get("id");

function formatProductPrice(value) {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: APP_CONFIG.CURRENCY }).format(Number(value || 0));
}

function displayProduct(product) {
    document.title = `${product.name} | Zimbeva Auto Parts`;
    detail.innerHTML = "";
    const imagePane = document.createElement("div");
    imagePane.className = "product-detail-image";
    if (product.image_url) {
        const image = document.createElement("img");
        image.src = product.image_url;
        image.alt = product.name;
        imagePane.appendChild(image);
    } else {
        imagePane.textContent = "⚙";
    }
    const info = document.createElement("div");
    info.className = "product-detail-info";
    const brand = document.createElement("span");
    brand.className = "product-brand";
    brand.textContent = product.brand || "Automotive";
    const title = document.createElement("h1");
    title.textContent = product.name || "Product details";
    const sku = document.createElement("p");
    sku.className = "product-description";
    sku.textContent = product.sku ? `SKU: ${product.sku}` : "";
    const description = document.createElement("p");
    description.textContent = product.description || "Quality automotive spare part.";
    const price = document.createElement("p");
    price.className = "product-price";
    price.textContent = formatProductPrice(product.price);
    const stock = Number(product.stock_quantity || 0);
    const availability = document.createElement("p");
    availability.className = `product-stock ${stock ? "" : "out"}`;
    availability.textContent = stock ? `${stock} available` : "Out of stock";
    const add = document.createElement("button");
    add.className = "add-cart-btn";
    add.textContent = stock ? "ADD TO CART +" : "OUT OF STOCK";
    add.disabled = stock < 1;
    add.addEventListener("click", () => {
        let cart;
        try { cart = JSON.parse(localStorage.getItem("zimbeva_cart") || "[]"); } catch { cart = []; }
        const existing = cart.find(item => String(item.id) === String(product.id));
        if (existing) {
            if (Number(existing.quantity) >= stock) return;
            existing.quantity += 1;
        } else {
            cart.push({ id: product.id, name: product.name, brand: product.brand || "", price: Number(product.price), image_url: product.image_url || "", quantity: 1 });
        }
        localStorage.setItem("zimbeva_cart", JSON.stringify(cart));
        updateProductCartCount();
        add.textContent = "ADDED TO CART";
        setTimeout(() => { add.textContent = "ADD TO CART +"; }, 1400);
    });
    info.append(brand, title, sku, description, price, availability, add);
    detail.append(imagePane, info);
}

function updateProductCartCount() {
    let cart = [];
    try { cart = JSON.parse(localStorage.getItem("zimbeva_cart") || "[]"); } catch { /* corrupted cart */ }
    document.getElementById("cartCount").textContent = cart.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
}

document.getElementById("currentYear").textContent = new Date().getFullYear();
document.getElementById("menuToggle").addEventListener("click", () => document.getElementById("mainNav").classList.toggle("show"));
updateProductCartCount();
if (!productId) {
    detail.textContent = "This product link is incomplete. Browse the shop to select a product.";
} else {
    API.getProduct(productId).then(displayProduct).catch(error => {
        detail.textContent = error.message || "This product could not be loaded.";
    });
}
