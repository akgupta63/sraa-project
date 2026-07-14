const adminToken = localStorage.getItem("adminToken");
const adminUsername = localStorage.getItem("adminUsername");

if (!adminToken) {
    window.location.href = "/admin-login.html";
}

document.getElementById("adminUsername").textContent =
    adminUsername || "Admin";

document
    .getElementById("logoutBtn")
    .addEventListener("click", logoutAdmin);

let allBookings = [];


// ================= LOGOUT ADMIN =================

function logoutAdmin() {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminUsername");

    window.location.href = "/admin-login.html";
}


// ================= HANDLE UNAUTHORIZED =================

function handleUnauthorized(response) {
    if (response.status === 401) {
        logoutAdmin();

        return true;
    }

    return false;
}


// ================= LOAD BOOKINGS =================

async function loadBookings() {
    try {
        const response = await fetch("/api/bookings", {
            headers: {
                Authorization: `Bearer ${adminToken}`,
            },
        });

        if (handleUnauthorized(response)) {
            return;
        }

        const data = await response.json();

        if (!data.success) {
            throw new Error(
                data.message || "Could not fetch bookings"
            );
        }

        allBookings = data.bookings;

        displayBookings(allBookings);

        updateDashboard();

    } catch (error) {
        console.error(
            "Error loading bookings:",
            error
        );

        document.getElementById(
            "bookingTableBody"
        ).innerHTML = `
            <tr>
                <td colspan="7">
                    Could not load bookings
                </td>
            </tr>
        `;
    }
}


// ================= DISPLAY BOOKINGS =================

function displayBookings(bookings) {
    const table = document.getElementById(
        "bookingTableBody"
    );

    table.innerHTML = "";

    if (bookings.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="7">
                    No bookings found
                </td>
            </tr>
        `;

        return;
    }

    bookings.forEach((booking) => {
        const bookingStatus =
            booking.status || "Pending";

        const assignedRoom =
            booking.assignedRoom || "Not Assigned";

        const statusClass =
            bookingStatus === "Confirmed"
                ? "status-confirmed"
                : "status-pending";

        const confirmButton =
            bookingStatus === "Pending"
                ? `
                    <button
                        class="confirm-btn"
                        onclick="confirmBooking('${booking._id}')"
                    >
                        Confirm
                    </button>
                  `
                : "";

        table.innerHTML += `
            <tr>

                <td>
                    ${booking.name}
                </td>

                <td>
                    ${booking.phone}
                </td>

                <td>
                    ${booking.email}
                </td>

                <td>
                    ${booking.roomType}
                </td>

                <td>
                    <strong>
                        ${assignedRoom}
                    </strong>
                </td>

                <td>
                    <span class="status ${statusClass}">
                        ${bookingStatus}
                    </span>
                </td>

                <td>
                    ${confirmButton}

                    <button
                        class="delete-btn"
                        onclick="deleteBooking('${booking._id}')"
                    >
                        Delete
                    </button>
                </td>

            </tr>
        `;
    });
}


// ================= UPDATE DASHBOARD =================

function updateDashboard() {
    const pendingBookings = allBookings.filter(
        (booking) =>
            !booking.status ||
            booking.status === "Pending"
    ).length;

    const confirmedBookings = allBookings.filter(
        (booking) =>
            booking.status === "Confirmed"
    ).length;

    document.getElementById(
        "totalBookings"
    ).textContent = allBookings.length;

    document.getElementById(
        "pendingBookings"
    ).textContent = pendingBookings;

    document.getElementById(
        "confirmedBookings"
    ).textContent = confirmedBookings;
}


// ================= SEARCH BOOKINGS =================

document
    .getElementById("searchBooking")
    .addEventListener("input", function () {
        const searchValue =
            this.value.toLowerCase();

        const filteredBookings =
            allBookings.filter((booking) => {
                const assignedRoom =
                    booking.assignedRoom || "";

                return (
                    booking.name
                        .toLowerCase()
                        .includes(searchValue) ||

                    booking.email
                        .toLowerCase()
                        .includes(searchValue) ||

                    booking.phone
                        .toLowerCase()
                        .includes(searchValue) ||

                    booking.roomType
                        .toLowerCase()
                        .includes(searchValue) ||

                    assignedRoom
                        .toLowerCase()
                        .includes(searchValue) ||

                    (booking.status || "Pending")
                        .toLowerCase()
                        .includes(searchValue)
                );
            });

        displayBookings(filteredBookings);
    });


// ================= CONFIRM BOOKING =================

async function confirmBooking(id) {
    const confirmStatus = confirm(
        "Confirm this booking and assign an available room?"
    );

    if (!confirmStatus) {
        return;
    }

    try {
        const response = await fetch(
            `/api/bookings/${id}/status`,
            {
                method: "PATCH",

                headers: {
                    "Content-Type":
                        "application/json",

                    Authorization:
                        `Bearer ${adminToken}`,
                },

                body: JSON.stringify({
                    status: "Confirmed",
                }),
            }
        );

        if (handleUnauthorized(response)) {
            return;
        }

        const data = await response.json();

        if (!data.success) {
            alert(
                data.message ||
                "Could not confirm booking"
            );

            return;
        }

        allBookings = allBookings.map(
            (booking) =>
                booking._id === id
                    ? data.booking
                    : booking
        );

        displayBookings(allBookings);

        updateDashboard();

        alert(
            `Booking confirmed successfully. Room ${data.booking.assignedRoom} assigned.`
        );

    } catch (error) {
        console.error(
            "Confirm booking error:",
            error
        );

        alert(
            "Could not confirm booking"
        );
    }
}


// ================= DELETE BOOKING =================

async function deleteBooking(id) {
    const confirmDelete = confirm(
        "Are you sure you want to delete this booking?"
    );

    if (!confirmDelete) {
        return;
    }

    try {
        const response = await fetch(
            `/api/bookings/${id}`,
            {
                method: "DELETE",

                headers: {
                    Authorization:
                        `Bearer ${adminToken}`,
                },
            }
        );

        if (handleUnauthorized(response)) {
            return;
        }

        const data = await response.json();

        if (!data.success) {
            alert(
                data.message ||
                "Could not delete booking"
            );

            return;
        }

        allBookings = allBookings.filter(
            (booking) =>
                booking._id !== id
        );

        displayBookings(allBookings);

        updateDashboard();

        alert(
            "Booking deleted successfully"
        );

    } catch (error) {
        console.error(
            "Delete error:",
            error
        );

        alert(
            "Could not delete booking"
        );
    }
}


// ================= START DASHBOARD =================

loadBookings();