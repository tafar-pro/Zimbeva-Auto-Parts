
let allProducts = [];

const productGrid = document.getElementById("productGrid");
const productStatus = document.getElementById("productStatus");
const emptyState = document.getElementById("emptyState");

function formatPrice(price) {
    const amount = Number(price);

    if (!Number.isFinite(amount)) {
        return "Price unavailable";
    }

    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: APP_CONFIG.CURRENCY,
        minimumFractionDigits: 2
    }).format(amount);
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const replacements = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return replacements[character];
    });
}

function getCart() {
    try {
        return JSON.parse(localStorage.getItem("zimbeva_cart") || "[]");
    } catch {
        return [];
    }
}

function updateCartCounter() {
    const cart = getCart();

    const total = cart.reduce((sum, item) => {
        return sum + Number(item.quantity || 0);
    }, 0);

    document.getElementById("cartCount").textContent = total;
}

function showToast(message) {
    const oldToast = document.querySelector(".toast");

    if (oldToast) {
        oldToast.remove();
    }

    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;

    document.body.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 3000);
}

function addToCart(productId) {
    const product = allProducts.find(item => String(item.id) === String(productId));

    if (!product) {
        showToast("Product could not be found.");
        return;
    }

    const availableStock = Number(product.stock_quantity || 0);

    if (availableStock < 1) {
        showToast("This product is currently out of stock.");
        return;
    }

    const cart = getCart();
    const existingItem = cart.find(item => String(item.id) === String(product.id));

    if (existingItem) {
        if (Number(existingItem.quantity) >= availableStock) {
            showToast("You have reached the available stock quantity.");
            return;
        }

        existingItem.quantity += 1;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            brand: product.brand || "",
            price: Number(product.price),
            image_url: product.image_url || "",
            quantity: 1
        });
    }

    localStorage.setItem("zimbeva_cart", JSON.stringify(cart));
    updateCartCounter();
    showToast(`${product.name} added to your cart.`);
}

function createProductCard(product) {
    const id = escapeHTML(product.id);
    const name = escapeHTML(product.name || "Unnamed product");
    const brand = escapeHTML(product.brand || "Automotive");
    const description = escapeHTML(product.description || "Quality automotive spare part.");
    const imageUrl = escapeHTML(product.image_url || "");
    const price = formatPrice(product.price);
    const stock = Number(product.stock_quantity || 0);

    const badge = product.is_featured
        ? '<span class="product-badge">FEATURED</span>'
        : "";

    const stockLabel = stock > 0
        ? `${stock} available`
        : "Out of stock";

    const stockClass = stock > 0 ? "" : "out";

    const imageContent = imageUrl
        ? `<img src="${imageUrl}" alt="${name}" loading="lazy"
              onerror="this.style.display='none'; this.nextElementSibling.style.display='block';">
           <span class="product-placeholder" style="display:none;">⚙</span>`
        : '<span class="product-placeholder">⚙</span>';

    return `
        <article class="product-card">
            <div class="product-image">
                ${badge}
                <a href="product.html?id=${encodeURIComponent(product.id)}" aria-label="View ${name}">${imageContent}</a>
            </div>

            <div class="product-info">
                <span class="product-brand">${brand}</span>
                <h3 class="product-name"><a href="product.html?id=${encodeURIComponent(product.id)}">${name}</a></h3>
                <p class="product-description">${description}</p>

                <div class="product-meta">
                    <span class="product-price">${price}</span>
                    <span class="product-stock ${stockClass}">${stockLabel}</span>
                </div>

                <div class="product-actions">
                    <button
                        class="add-cart-btn"
                        data-product-id="${id}"
                        ${stock < 1 ? "disabled" : ""}
                    >
                        ${stock > 0 ? "ADD TO CART +" : "OUT OF STOCK"}
                    </button>
                </div>
            </div>
        </article>
    `;
}

function displayProducts(products) {
    productGrid.innerHTML = "";

    if (!products.length) {
        emptyState.hidden = false;
        productStatus.textContent = "No matching products.";
        return;
    }

    emptyState.hidden = true;

    productGrid.innerHTML = products
        .map(product => createProductCard(product))
        .join("");

    productStatus.textContent = `Showing ${products.length} product(s)`;
}

async function loadProducts() {
    productStatus.textContent = "Connecting to the Zimbeva catalogue...";

    try {
        allProducts = await API.getAllProducts();

        // Keep active products only in case the API returns inactive records.
        allProducts = allProducts.filter(product => product.is_active !== false);

        // Prefer featured products, then fill remaining slots with other products.
        const featured = allProducts.filter(product => product.is_featured === true);
        const others = allProducts.filter(product => product.is_featured !== true);

        const homepageProducts = [...featured, ...others]
            .slice(0, APP_CONFIG.HOMEPAGE_PRODUCT_LIMIT);

        displayProducts(homepageProducts);

        if (allProducts.length === 0) {
            productStatus.textContent = "Your catalogue is connected, but no active products have been added yet.";
        }

    } catch (error) {
        productGrid.innerHTML = `
            <div class="loading-card" style="grid-column: 1 / -1;">
                <div>
                    <h3 style="color:white; margin-bottom:8px;">Unable to load products</h3>
                    <p>Please check that your FastAPI server is running.</p>
                    <button class="btn btn-outline" id="retryProducts" style="margin-top:15px;">
                        Try Again
                    </button>
                </div>
            </div>
        `;

        productStatus.textContent = "Could not connect to the product catalogue.";

        document.getElementById("retryProducts").addEventListener("click", loadProducts);
    }
}

async function loadCategories() {
    const grid = document.getElementById("categoryGrid");
    try {
        const categories = await API.getCategories();
        if (!categories.length) {
            grid.innerHTML = '<p class="product-description">No active categories are available.</p>';
            return;
        }
        grid.innerHTML = categories.map(category => `
            <a href="#featured" class="category-card" data-category-id="${escapeHTML(category.id)}">
                <div class="category-icon">⚙</div>
                <h3>${escapeHTML(category.name)}</h3>
                <p>${escapeHTML(category.description || "Explore available parts")}</p>
                <span class="category-arrow">↗</span>
            </a>`).join("");
        grid.querySelectorAll(".category-card").forEach(card => card.addEventListener("click", async () => {
            const categoryId = card.dataset.categoryId;
            document.getElementById("productSearch").value = "";
            productStatus.textContent = "Loading this category...";
            try {
                const filtered = await API.getAllProducts({ category_id: categoryId });
                displayProducts(filtered);
            } catch (error) {
                productStatus.textContent = "Could not load this category. Please try again.";
            }
            document.getElementById("featured").scrollIntoView({ behavior: "smooth" });
        }));
    } catch (error) {
        grid.innerHTML = '<p class="product-description">Categories could not be loaded. Please try again later.</p>';
    }
}

// Product search
document.getElementById("searchForm").addEventListener("submit", event => {
    event.preventDefault();

    const searchTerm = document.getElementById("productSearch")
        .value.trim().toLowerCase();

    if (!searchTerm) {
        displayProducts(allProducts.slice(0, APP_CONFIG.HOMEPAGE_PRODUCT_LIMIT));
        return;
    }

    const filtered = allProducts.filter(product => {
        const searchableText = [
            product.name,
            product.brand,
            product.sku,
            product.description
        ].join(" ").toLowerCase();

        return searchableText.includes(searchTerm);
    });

    displayProducts(filtered);

    document.getElementById("featured").scrollIntoView({
        behavior: "smooth"
    });
});

// Add-to-cart buttons
productGrid.addEventListener("click", event => {
    const button = event.target.closest(".add-cart-btn");

    if (!button) return;

    addToCart(button.dataset.productId);
});

// Mobile navigation
document.getElementById("menuToggle").addEventListener("click", () => {
    document.getElementById("mainNav").classList.toggle("show");
});

document.querySelectorAll(".main-nav a").forEach(link => {
    link.addEventListener("click", () => {
        document.getElementById("mainNav").classList.remove("show");
    });
});

// Footer year and cart counter
document.getElementById("currentYear").textContent = new Date().getFullYear();

updateCartCounter();
loadProducts();
loadCategories();
