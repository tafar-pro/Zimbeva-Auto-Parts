
const API = {

    // ==================================================
    // CENTRAL API REQUEST HANDLER
    // ==================================================

    async request(endpoint, options = {}, token = null) {

        const headers = {
            "Accept": "application/json",
            ...(options.headers || {})
        };

        // Attach administrator access token when required
        if (token) {
            headers["Authorization"] = `Bearer ${token}`;
        }

        const response = await fetch(
            `${APP_CONFIG.API_BASE_URL}${endpoint}`,
            {
                ...options,
                headers
            }
        );

        let result;

        try {
            result = await response.json();
        } catch {
            result = {};
        }

        if (!response.ok) {

            const errorMessage =
                result.detail ||
                result.message ||
                `API request failed with status ${response.status}`;

            throw new Error(errorMessage);
        }

        return result;
    },


    // ==================================================
    // CUSTOMER STOREFRONT
    // GET ACTIVE PRODUCTS
    // ==================================================

    async getProducts(params = {}) {

        const query = new URLSearchParams(params);

        const result = await this.request(
            `/products/?${query.toString()}`
        );

        // Maintain compatibility with your homepage:
        // This method returns an array of products.

        if (Array.isArray(result)) {
            return result;
        }

        if (Array.isArray(result.products)) {
            return result.products;
        }

        if (Array.isArray(result.items)) {
            return result.items;
        }

        if (Array.isArray(result.data)) {
            return result.data;
        }

        console.warn(
            "Unexpected products API response:",
            result
        );

        return [];
    },

    async getProductsPage(params = {}) {
        const query = new URLSearchParams(params);
        return this.request(`/products/?${query.toString()}`);
    },

    async getAllProducts(params = {}) {
        const limit = Number(params.limit || 100);
        let page = 1;
        const products = [];

        while (true) {
            const result = await this.getProductsPage({ ...params, page, limit });
            const pageProducts = Array.isArray(result.products) ? result.products : [];
            products.push(...pageProducts);
            if (pageProducts.length < limit) return products;
            page += 1;
        }
    },

    async getAdminProductCount(token) {
        return this.request("/products/manage/count", { method: "GET" }, token);
    },


    // ==================================================
    // CUSTOMER STOREFRONT
    // GET SINGLE PRODUCT
    // ==================================================

    async getProduct(productId) {

        const result = await this.request(
            `/products/${encodeURIComponent(productId)}`
        );

        return result.product || result;
    },


    // ==================================================
    // GET ACTIVE CATEGORIES
    // PUBLIC ENDPOINT
    // ==================================================

    async getCategories() {

        const result = await this.request(
            "/products/categories/"
        );

        return result.categories || [];
    },


    // ==================================================
    // ADMIN PRODUCT MANAGEMENT
    // GET ALL PRODUCTS
    // INCLUDES INACTIVE PRODUCTS
    // ==================================================

    async getAdminProducts(token, params = {}) {

        const query = new URLSearchParams(params);

        return this.request(
            `/products/manage/?${query.toString()}`,
            {
                method: "GET"
            },
            token
        );
    },


    // ==================================================
    // ADMIN PRODUCT MANAGEMENT
    // CREATE PRODUCT
    // ==================================================

    async createProduct(product, token) {

        return this.request(
            "/products/",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(product)
            },
            token
        );
    },


    // ==================================================
    // ADMIN PRODUCT MANAGEMENT
    // UPDATE PRODUCT
    // ==================================================

    async updateProduct(productId, product, token) {

        return this.request(
            `/products/${encodeURIComponent(productId)}`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(product)
            },
            token
        );
    },


    // ==================================================
    // ADMIN PRODUCT MANAGEMENT
    // DEACTIVATE PRODUCT
    // ==================================================

    async deactivateProduct(productId, token) {

        return this.request(
            `/products/${encodeURIComponent(productId)}`,
            {
                method: "DELETE"
            },
            token
        );
    },


    // ==================================================
    // ADMIN PRODUCT MANAGEMENT
    // UPLOAD PRODUCT IMAGE
    // SUPABASE STORAGE
    // ==================================================

    async uploadProductImage(file, token) {

        const formData = new FormData();

        formData.append("file", file);

        return this.request(
            "/products/upload-image",
            {
                method: "POST",
                body: formData
            },
            token
        );
    }

};
