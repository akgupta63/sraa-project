const loginForm = document.getElementById("adminLoginForm");

const existingToken = localStorage.getItem("adminToken");

if (existingToken) {
    window.location.href = "/admin.html";
}

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const username =
        document.getElementById("username").value.trim();

    const password =
        document.getElementById("password").value;

    const loginMessage =
        document.getElementById("loginMessage");

    loginMessage.textContent = "Logging in...";

    try {
        const response = await fetch("/api/admin/login", {
            method: "POST",

            headers: {
                "Content-Type": "application/json",
            },

            body: JSON.stringify({
                username,
                password,
            }),
        });

        const data = await response.json();

        if (!data.success) {
            loginMessage.textContent = data.message;
            return;
        }

        localStorage.setItem(
            "adminToken",
            data.token
        );

        localStorage.setItem(
            "adminUsername",
            data.username
        );

        window.location.href = "/admin.html";

    } catch (error) {
        console.error("Login error:", error);

        loginMessage.textContent =
            "Could not connect to server";
    }
});