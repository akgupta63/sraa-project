// ================= DARK MODE TOGGLE =================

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


// ================= LOAD SAVED THEME =================

if (localStorage.getItem("theme") === "dark") {
  document.body.classList.add("dark");
}

updateThemeIcon();


// ================= BOOKING ELEMENTS =================

const form = document.getElementById("bookingForm");

const successMsg = document.getElementById("successMsg");

const roomTypeSelect = document.getElementById("roomType");


// ================= LOAD AVAILABLE ROOM TYPES =================

async function loadAvailableRooms() {
  try {
    const response = await fetch("/api/public/rooms");

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(
        data.message || "Could not load available rooms"
      );
    }

    roomTypeSelect.innerHTML = "";

    if (data.rooms.length === 0) {
      roomTypeSelect.innerHTML = `
        <option value="">
          No rooms available
        </option>
      `;

      roomTypeSelect.disabled = true;

      return;
    }

    roomTypeSelect.disabled = false;

    roomTypeSelect.innerHTML = `
      <option value="">
        Select Available Room Type
      </option>
    `;

    const availableRoomTypes = [
      ...new Set(
        data.rooms.map((room) => room.roomType)
      ),
    ];

    availableRoomTypes.forEach((roomType) => {
      const availableCount = data.rooms.filter(
        (room) => room.roomType === roomType
      ).length;

      const option = document.createElement("option");

      option.value = roomType;

      option.textContent =
        `${roomType} (${availableCount} available)`;

      roomTypeSelect.appendChild(option);
    });

  } catch (error) {
    console.error("Available rooms error:", error);

    roomTypeSelect.innerHTML = `
      <option value="">
        Could not load rooms
      </option>
    `;

    roomTypeSelect.disabled = true;
  }
}


// ================= BOOKING FORM =================

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  successMsg.classList.add("hidden");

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

      await loadAvailableRooms();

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


// ================= START WEBSITE =================

loadAvailableRooms();