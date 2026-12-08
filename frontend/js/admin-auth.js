
const supabaseClient = window.supabase.createClient(
    APP_CONFIG.SUPABASE_URL,
    APP_CONFIG.SUPABASE_PUBLISHABLE_KEY
);

const loginForm = document.getElementById("adminLoginForm");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const loginButton = document.getElementById("loginButton");
const errorMessage = document.getElementById("errorMessage");

function showError(message) {
    errorMessage.textContent = message;
    errorMessage.style.display = "block";
}

function clearError() {
    errorMessage.textContent = "";
    errorMessage.style.display = "none";
}

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    clearError();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    loginButton.disabled = true;
    loginButton.textContent = "Signing in...";

    try {
        // Authenticate the administrator with Supabase
        const { data, error } =
            await supabaseClient.auth.signInWithPassword({
                email: email,
                password: password
            });

        if (error) {
            throw new Error(error.message);
        }

        if (!data.session) {
            throw new Error("Login session could not be created.");
        }

        // Verify administrator permissions with FastAPI
        const response = await fetch(
            `${APP_CONFIG.API_BASE_URL}/admin/me`,
            {
                method: "GET",
                headers: {
                    "Authorization":
                        `Bearer ${data.session.access_token}`,
                    "Content-Type": "application/json"
                }
            }
        );

        if (!response.ok) {
            await supabaseClient.auth.signOut();

            if (response.status === 403) {
                throw new Error(
                    "Your account does not have administrator permissions."
                );
            }

            if (response.status === 401) {
                throw new Error(
                    "Your session could not be verified. Please sign in again."
                );
            }

            throw new Error(
                "Unable to verify administrator access."
            );
        }

        const result = await response.json();

        console.log("Administrator verified:", result);

        window.location.href = "admin-dashboard.html";

    } catch (error) {
        console.error("Login error:", error);

        showError(
            error.message || "Login failed. Please try again."
        );

    } finally {
        loginButton.disabled = false;
        loginButton.textContent = "Sign In";
    }
});
