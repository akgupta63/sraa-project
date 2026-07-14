// Dark mode toggle
const themeToggle = document.getElementById("themeToggle");

function updateThemeIcon() {
  themeToggle.textContent = document.body.classList.contains("dark")
    ? "☀️"
    : "🌙";
}

themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("dark");

  const mode = document.body.classList.contains("dark")
    ? "dark"
    : "light";

  localStorage.setItem("theme", mode);

  updateThemeIcon();
});

// Load saved theme
if (localStorage.getItem("theme") === "dark") {
  document.body.classList.add("dark");
}

updateThemeIcon();


// Booking form handling
const form = document.getElementById("bookingForm");
const successMsg = document.getElementById("successMsg");

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const booking = {
    name: form.name.value.trim(),
    email: form.email.value.trim(),
    phone: form.phone.value.trim(),
    roomType: form.roomType.value,
  };

  try {
    const response = await fetch("/api/bookings", {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify(booking),
    });

    const data = await response.json();

    if (response.ok && data.success) {
      successMsg.textContent =
        "Thank you! Your booking request for Sraa Hostel is saved.";

      successMsg.classList.remove("hidden");

      form.reset();
    } else {
      successMsg.textContent =
        data.message || "Booking failed. Please try again.";

      successMsg.classList.remove("hidden");
    }
  } catch (error) {
    console.error("Booking Error:", error);

    successMsg.textContent =
      "Server error. Please try again.";

    successMsg.classList.remove("hidden");
  }
});