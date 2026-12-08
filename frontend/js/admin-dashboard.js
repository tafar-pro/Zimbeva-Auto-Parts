
const dashboardSupabase = window.supabase.createClient(
    APP_CONFIG.SUPABASE_URL,
    APP_CONFIG.SUPABASE_PUBLISHABLE_KEY
);

const adminEmail = document.getElementById("adminEmail");
const logoutButton = document.getElementById("logoutButton");

let adminToken = null;
let categories = [];
let products = [];

const productForm = document.getElementById("productForm");
const productFormSection = document.getElementById("productFormSection");
const productTableBody = document.getElementById("productsTableBody");
const productFormMessage = document.getElementById("productFormMessage");
const productTableMessage = document.getElementById("productTableMessage");


// ==================================================
// GENERAL HELPERS
// ==================================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}


function formatPrice(value) {
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD"
    }).format(Number(value || 0));
}


function createSlug(value) {
    return String(value || "")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}


function showFormMessage(message, type = "success") {
    productFormMessage.textContent = message;
    productFormMessage.className = `form-message ${type}`;
}


function clearFormMessage() {
    productFormMessage.textContent = "";
    productFormMessage.className = "form-message";
}


// ==================================================
// DASHBOARD INITIALIZATION
// ==================================================

async function initializeDashboard() {

    try {

        const { data, error } =
            await dashboardSupabase.auth.getSession();

        if (error || !data.session) {
            window.location.replace("admin-login.html");
            return;
        }

        adminToken = data.session.access_token;

        const response = await fetch(
            `${APP_CONFIG.API_BASE_URL}/admin/me`,
            {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${adminToken}`,
                    "Accept": "application/json"
                }
            }
        );

        if (!response.ok) {
            await dashboardSupabase.auth.signOut();
            window.location.replace("admin-login.html");
            return;
        }

        const result = await response.json();

        adminEmail.textContent = result.admin.email;

        await loadCategories();
        await loadProducts();
        await loadDashboardStatistics();

    } catch (error) {

        console.error("Dashboard initialization error:", error);

        adminEmail.textContent = "Connection error";

        productTableMessage.textContent =
            "Unable to connect to the backend. Check that FastAPI is running.";
    }
}


// ==================================================
// LOAD CATEGORIES
// ==================================================

async function loadCategories() {

    try {

        const result = await API.getCategories();

        categories = result.categories || [];

        const productCategory =
            document.getElementById("productCategory");

        const categoryFilter =
            document.getElementById("categoryFilter");

        productCategory.innerHTML =
            '<option value="">Select a category</option>';

        categoryFilter.innerHTML =
            '<option value="">All Categories</option>';

        categories.forEach(category => {

            const option1 = document.createElement("option");
            option1.value = category.id;
            option1.textContent = category.name;

            productCategory.appendChild(option1);

            const option2 = document.createElement("option");
            option2.value = category.id;
            option2.textContent = category.name;

            categoryFilter.appendChild(option2);
        });

        document.getElementById("totalCategories").textContent =
            categories.length;

    } catch (error) {

        console.error("Category loading error:", error);

        document.getElementById("productCategory").innerHTML =
            '<option value="">Could not load categories</option>';

        document.getElementById("totalCategories").textContent = "N/A";
    }
}


// ==================================================
// LOAD ADMIN PRODUCTS
// ==================================================

async function loadProducts() {

    productTableMessage.textContent = "Loading products...";

    const search = document.getElementById("productSearch").value.trim();
    const categoryId = document.getElementById("categoryFilter").value;

    const params = {
        page: 1,
        limit: 200
    };

    if (search) {
        params.search = search;
    }

    if (categoryId) {
        params.category_id = categoryId;
    }

    try {

        const result = await API.getAdminProducts(
            adminToken,
            params
        );

        products = result.products || [];

        renderProducts();

        document.getElementById("totalProducts").textContent =
            products.length;

        productTableMessage.textContent =
            products.length === 0
                ? "No products found. Add your first product above."
                : `${products.length} product(s) found.`;

    } catch (error) {

        console.error("Product loading error:", error);

        productTableMessage.textContent =
            `Could not load products: ${error.message}`;

        productTableBody.innerHTML = "";
        document.getElementById("totalProducts").textContent = "N/A";
    }
}


// ==================================================
// RENDER PRODUCT TABLE
// ==================================================

function renderProducts() {

    productTableBody.innerHTML = "";

    if (!products.length) {
        return;
    }

    products.forEach(product => {

        const category = categories.find(
            item => item.id === product.category_id
        );

        const categoryName = category
            ? category.name
            : "Uncategorised";

        const image = product.image_url
            ? `<img class="product-thumb"
                    src="${escapeHTML(product.image_url)}"
                    alt="${escapeHTML(product.name)}"
                    loading="lazy">`
            : `<div class="product-thumb"
                    style="display:flex;align-items:center;justify-content:center;font-size:10px;">
                    No image
               </div>`;

        const status = product.is_active
            ? '<span class="badge active">Active</span>'
            : '<span class="badge inactive">Inactive</span>';

        const actionButton = product.is_active
            ? `<button class="deactivate-btn"
                       data-action="deactivate"
                       data-id="${escapeHTML(product.id)}">
                    Deactivate
               </button>`
            : `<button class="activate-btn"
                       data-action="activate"
                       data-id="${escapeHTML(product.id)}">
                    Activate
               </button>`;

        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${image}</td>

            <td>
                <strong>${escapeHTML(product.name)}</strong>
                <br>
                <small style="color:#888;">
                    ${escapeHTML(product.brand || "No brand")}
                </small>
            </td>

            <td>${escapeHTML(product.sku)}</td>

            <td>${escapeHTML(categoryName)}</td>

            <td>${formatPrice(product.price)}</td>

            <td>${Number(product.stock_quantity || 0)}</td>

            <td>${status}</td>

            <td>
                <div class="table-actions">
                    <button class="edit-btn"
                            data-action="edit"
                            data-id="${escapeHTML(product.id)}">
                        Edit
                    </button>

                    ${actionButton}
                </div>
            </td>
        `;

        productTableBody.appendChild(row);
    });
}


// ==================================================
// DASHBOARD STATISTICS
// ==================================================

async function loadDashboardStatistics() {

    try {

        const result = await API.getAdminProducts(
            adminToken,
            {
                page: 1,
                limit: 200
            }
        );

        document.getElementById("totalProducts").textContent =
            (result.products || []).length;

    } catch (error) {

        console.error("Statistics error:", error);

        document.getElementById("totalProducts").textContent = "N/A";
    }
}


// ==================================================
// OPEN PRODUCT FORM
// ==================================================

function openProductForm() {

    productForm.reset();

    document.getElementById("productId").value = "";
    document.getElementById("imageUrl").value = "";

    document.getElementById("productActive").checked = true;
    document.getElementById("productFeatured").checked = false;

    document.getElementById("productStock").value = 0;
    document.getElementById("productReorderLevel").value = 5;

    document.getElementById("productFormTitle").textContent =
        "Add New Product";

    document.getElementById("saveProductButton").textContent =
        "Save Product";

    document.getElementById("productImagePreview").textContent =
        "No image selected";

    document.getElementById("imageUploadStatus").textContent = "";

    clearFormMessage();

    productFormSection.style.display = "block";

    productFormSection.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}


// ==================================================
// EDIT PRODUCT
// ==================================================

function editProduct(productId) {

    const product = products.find(
        item => item.id === productId
    );

    if (!product) {
        alert("Product could not be found.");
        return;
    }

    openProductForm();

    document.getElementById("productId").value = product.id;
    document.getElementById("productName").value = product.name || "";
    document.getElementById("productSku").value = product.sku || "";
    document.getElementById("productCategory").value =
        product.category_id || "";

    document.getElementById("productBrand").value = product.brand || "";
    document.getElementById("productPrice").value = product.price ?? "";
    document.getElementById("productCostPrice").value =
        product.cost_price ?? "";

    document.getElementById("productStock").value =
        product.stock_quantity ?? 0;

    document.getElementById("productReorderLevel").value =
        product.reorder_level ?? 5;

    document.getElementById("productDescription").value =
        product.description || "";

    document.getElementById("imageUrl").value =
        product.image_url || "";

    document.getElementById("productFeatured").checked =
        Boolean(product.is_featured);

    document.getElementById("productActive").checked =
        Boolean(product.is_active);

    const preview = document.getElementById("productImagePreview");

    if (product.image_url) {

        preview.innerHTML = "";

        const image = document.createElement("img");
        image.src = product.image_url;
        image.alt = product.name;

        preview.appendChild(image);

    } else {

        preview.textContent = "No image selected";
    }

    document.getElementById("productFormTitle").textContent =
        "Edit Product";

    document.getElementById("saveProductButton").textContent =
        "Update Product";
}


// ==================================================
// IMAGE PREVIEW
// ==================================================

document.getElementById("productImage").addEventListener(
    "change",
    event => {

        const file = event.target.files[0];

        const preview =
            document.getElementById("productImagePreview");

        const status =
            document.getElementById("imageUploadStatus");

        status.textContent = "";

        if (!file) {
            return;
        }

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {
            alert("Only JPG, PNG and WEBP images are allowed.");
            event.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            alert("Image must not exceed 5 MB.");
            event.target.value = "";
            return;
        }

        const imageUrl = URL.createObjectURL(file);

        preview.innerHTML = "";

        const image = document.createElement("img");
        image.src = imageUrl;
        image.alt = "Product preview";

        preview.appendChild(image);

        status.textContent = "Image ready for upload.";
    }
);


// ==================================================
// SAVE OR UPDATE PRODUCT
// ==================================================

productForm.addEventListener("submit", async event => {

    event.preventDefault();

    const saveButton =
        document.getElementById("saveProductButton");

    const productId =
        document.getElementById("productId").value;

    const imageFile =
        document.getElementById("productImage").files[0];

    const categoryId =
        document.getElementById("productCategory").value;

    const productName =
        document.getElementById("productName").value.trim();

    const sku =
        document.getElementById("productSku").value.trim();

    const price =
        document.getElementById("productPrice").value;

    const stock =
        document.getElementById("productStock").value;

    const reorderLevel =
        document.getElementById("productReorderLevel").value;

    if (!productName || !sku || price === "" ||
        stock === "" || reorderLevel === "") {

        showFormMessage(
            "Please complete all required fields.",
            "error"
        );

        return;
    }

    const numericPrice = Number(price);
    const numericStock = Number(stock);
    const numericReorder = Number(reorderLevel);

    if (!Number.isFinite(numericPrice) || numericPrice < 0 ||
        !Number.isInteger(numericStock) || numericStock < 0 ||
        !Number.isInteger(numericReorder) || numericReorder < 0) {

        showFormMessage(
            "Enter valid price and whole-number stock values.",
            "error"
        );

        return;
    }

    saveButton.disabled = true;
    saveButton.textContent = "Saving...";

    clearFormMessage();

    try {

        let imageUrl =
            document.getElementById("imageUrl").value || null;

        // Upload a newly selected image first.
        if (imageFile) {

            document.getElementById("imageUploadStatus").textContent =
                "Uploading image...";

            const uploadResult = await API.uploadProductImage(
                imageFile,
                adminToken
            );

            imageUrl = uploadResult.image_url;

            document.getElementById("imageUrl").value = imageUrl;

            document.getElementById("imageUploadStatus").textContent =
                "Image uploaded successfully.";
        }

        const productData = {
            name: productName,
            sku: sku,
            category_id: categoryId || null,
            brand: document.getElementById("productBrand").value.trim() || null,
            description: document.getElementById("productDescription").value.trim() || null,
            slug: createSlug(productName),
            price: numericPrice,
            cost_price:
                document.getElementById("productCostPrice").value === ""
                    ? null
                    : Number(document.getElementById("productCostPrice").value),
            currency: "USD",
            stock_quantity: numericStock,
            reorder_level: numericReorder,
            image_url: imageUrl,
            is_featured:
                document.getElementById("productFeatured").checked,
            is_active:
                document.getElementById("productActive").checked
        };

        if (productData.cost_price !== null &&
            (!Number.isFinite(productData.cost_price) ||
             productData.cost_price < 0)) {

            throw new Error("Enter a valid cost price.");
        }

        if (productId) {

            await API.updateProduct(
                productId,
                productData,
                adminToken
            );

            showFormMessage(
                "Product updated successfully.",
                "success"
            );

        } else {

            await API.createProduct(
                productData,
                adminToken
            );

            showFormMessage(
                "Product created successfully.",
                "success"
            );
        }

        await loadProducts();
        await loadDashboardStatistics();

        setTimeout(() => {
            productFormSection.style.display = "none";
            productForm.reset();
        }, 900);

    } catch (error) {

        console.error("Product save error:", error);

        showFormMessage(
            error.message || "Could not save product.",
            "error"
        );

    } finally {

        saveButton.disabled = false;

        saveButton.textContent = productId
            ? "Update Product"
            : "Save Product";
    }
});


// ==================================================
// PRODUCT TABLE ACTIONS
// ==================================================

productTableBody.addEventListener("click", async event => {

    const button = event.target.closest("button[data-action]");

    if (!button) {
        return;
    }

    const action = button.dataset.action;
    const productId = button.dataset.id;

    if (action === "edit") {
        editProduct(productId);
        return;
    }

    const product = products.find(
        item => item.id === productId
    );

    if (!product) {
        return;
    }

    if (action === "deactivate") {

        const confirmed = confirm(
            `Are you sure you want to deactivate "${product.name}"? It will no longer appear in the public store.`
        );

        if (!confirmed) {
            return;
        }

        button.disabled = true;

        try {

            await API.deactivateProduct(
                productId,
                adminToken
            );

            alert("Product deactivated successfully.");

            await loadProducts();
            await loadDashboardStatistics();

        } catch (error) {

            console.error("Deactivation error:", error);

            alert(error.message);

            button.disabled = false;
        }

        return;
    }

    if (action === "activate") {

        const confirmed = confirm(
            `Reactivate "${product.name}"?`
        );

        if (!confirmed) {
            return;
        }

        button.disabled = true;

        try {

            await API.updateProduct(
                productId,
                { is_active: true },
                adminToken
            );

            alert("Product activated successfully.");

            await loadProducts();
            await loadDashboardStatistics();

        } catch (error) {

            console.error("Activation error:", error);

            alert(error.message);

            button.disabled = false;
        }
    }
});


// ==================================================
// SEARCH AND FILTER
// ==================================================

let searchTimeout = null;

document.getElementById("productSearch").addEventListener(
    "input",
    () => {

        clearTimeout(searchTimeout);

        searchTimeout = setTimeout(() => {
            loadProducts();
        }, 400);
    }
);


document.getElementById("categoryFilter").addEventListener(
    "change",
    loadProducts
);


document.getElementById("refreshProductsButton").addEventListener(
    "click",
    async () => {
        await loadCategories();
        await loadProducts();
    }
);


// ==================================================
// FORM BUTTONS
// ==================================================

document.getElementById("addNewProductButton").addEventListener(
    "click",
    openProductForm
);


document.getElementById("cancelProductButton").addEventListener(
    "click",
    () => {
        productForm.reset();
        productFormSection.style.display = "none";
        clearFormMessage();
    }
);


// ==================================================
// SIGN OUT
// ==================================================

logoutButton.addEventListener("click", async () => {

    logoutButton.disabled = true;
    logoutButton.textContent = "Signing out...";

    const { error } = await dashboardSupabase.auth.signOut();

    if (error) {

        console.error("Sign out error:", error);

        alert("Unable to sign out. Please try again.");

        logoutButton.disabled = false;
        logoutButton.textContent = "Sign Out";

        return;
    }

    window.location.replace("admin-login.html");
});


// ==================================================
// START DASHBOARD
// ==================================================

initializeDashboard();
