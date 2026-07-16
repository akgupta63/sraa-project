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
let dashboardStats = {};
let roomChart = null;
let studentChart = null;
let deleteBookingId = null;

// ================= LOGOUT ADMIN =================

function logoutAdmin() {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminUsername");

    window.location.href = "/admin-login.html";
}

// ================= TOAST =================

function showToast(message, type = "success") {

    const toast = document.getElementById("toast");

    toast.className = `toast ${type}`;

    toast.textContent = message;

    requestAnimationFrame(() => {
        toast.classList.add("show");
    });

    setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);
}

// ================= DELETE MODAL =================

function openDeleteModal(id) {

    deleteBookingId = id;

    document
        .getElementById("deleteModal")
        .classList.add("show");

}

function closeDeleteModal() {

    deleteBookingId = null;

    document
        .getElementById("deleteModal")
        .classList.remove("show");

}

document
    .getElementById("cancelDelete")
    .addEventListener("click", closeDeleteModal);

document
    .getElementById("confirmDelete")
    .addEventListener("click", () => {

        if (deleteBookingId) {

            deleteBooking(deleteBookingId);

        }

    });
// ================= HANDLE UNAUTHORIZED =================

function handleUnauthorized(response) {
    if (response.status === 401) {
        logoutAdmin();

        return true;
    }

    return false;
}

// ================= EXPORT EXCEL =================

document
    .getElementById("exportExcel")
    .addEventListener("click", exportExcel);

async function exportExcel() {

    try {

        const response = await fetch(
            "/api/export/excel",
            {
                headers: {
                    Authorization: `Bearer ${adminToken}`,
                },
            }
        );

        if (handleUnauthorized(response)) return;

        const blob = await response.blob();

        const url = window.URL.createObjectURL(blob);

        const a = document.createElement("a");

        a.href = url;
        a.download = "Bookings.xlsx";

        document.body.appendChild(a);

        a.click();

        a.remove();

        window.URL.revokeObjectURL(url);

        // ✅ Success Toast
        showToast("Excel exported successfully");

    } catch (error) {

        console.error(error);

        // ❌ Error Toast
        showToast("Excel export failed", "error");

    }

}


// ================= EXPORT PDF =================

document
    .getElementById("exportPDF")
    .addEventListener("click", exportPDF);

async function exportPDF() {

    try {

        const response = await fetch(
            "/api/export/pdf",
            {
                headers: {
                    Authorization: `Bearer ${adminToken}`,
                },
            }
        );

        if (handleUnauthorized(response)) return;

        const blob = await response.blob();

        const url = window.URL.createObjectURL(blob);

        const a = document.createElement("a");

        a.href = url;
        a.download = "Bookings.pdf";

        document.body.appendChild(a);

        a.click();

        a.remove();

        window.URL.revokeObjectURL(url);

        // ✅ Success Toast
        showToast("PDF exported successfully");

    } catch (error) {

        console.error(error);

        // ❌ Error Toast
        showToast("PDF export failed", "error");

    }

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

await loadDashboardStats();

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

        let statusClass = "status-pending";

        if (
            bookingStatus === "Confirmed" ||
            bookingStatus === "Checked In"
        ) {
            statusClass = "status-confirmed";
        }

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

        const checkInButton =
    bookingStatus === "Confirmed"
        ? (
            booking.roomOccupied
                ? `
                    <span
                        class="status status-pending"
                    >
                        Room Occupied
                    </span>
                  `
                : `
                    <button
                        class="checkin-btn"
                        onclick="checkInBooking('${booking._id}')"
                    >
                        Check In
                    </button>
                  `
        )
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

                    ${checkInButton}

                    <button
                        class="delete-btn"
                        onclick="openDeleteModal('${booking._id}')"
                    >
                        Delete
                    </button>

                </td>

            </tr>
        `;

    });

}

// ================= LOAD DASHBOARD STATS =================

async function loadDashboardStats() {

    try {

        const response = await fetch(
            "/api/dashboard/stats",
            {
                headers: {
                    Authorization: `Bearer ${adminToken}`,
                },
            }
        );

        if (handleUnauthorized(response)) {
            return;
        }

        const data = await response.json();

        if (!data.success) {
            throw new Error(
                data.message ||
                "Could not load dashboard stats"
            );
        }

        dashboardStats = data.stats;

    } catch (error) {

        console.error(
            "Dashboard Stats Error:",
            error
        );

    }

}

// ================= UPDATE DASHBOARD =================

function updateDashboard() {

    document.getElementById(
        "totalRooms"
    ).textContent =
        dashboardStats.totalRooms || 0;

    document.getElementById(
        "availableRooms"
    ).textContent =
        dashboardStats.availableRooms || 0;

    document.getElementById(
        "occupiedRooms"
    ).textContent =
        dashboardStats.occupiedRooms || 0;

    document.getElementById(
        "totalBookings"
    ).textContent =
        dashboardStats.totalBookings || 0;

    document.getElementById(
        "checkedInStudents"
    ).textContent =
        dashboardStats.checkedInStudents || 0;

    document.getElementById(
        "checkedOutStudents"
    ).textContent =
        dashboardStats.checkedOutStudents || 0;
renderCharts();

}
// ================= CHARTS =================

function renderCharts() {

    if (roomChart) {
        roomChart.destroy();
    }

    if (studentChart) {
        studentChart.destroy();
    }

    const roomCtx =
        document
            .getElementById("roomChart")
            .getContext("2d");

    roomChart = new Chart(roomCtx, {

        type: "doughnut",

        data: {

            labels: [
                "Available",
                "Occupied",
            ],

            datasets: [{

                data: [

                    dashboardStats.availableRooms,

                    dashboardStats.occupiedRooms,

                ],

                backgroundColor: [
                    "#22c55e",
                    "#ef4444",
                ],

            }],

        },

        options: {

            responsive: true,

            plugins: {

                legend: {
                    position: "bottom",
                },

            },

        },

    });


    const studentCtx =
        document
            .getElementById("studentChart")
            .getContext("2d");

    studentChart = new Chart(studentCtx, {

        type: "pie",

        data: {

            labels: [
                "Checked In",
                "Checked Out",
            ],

            datasets: [{

                data: [

                    dashboardStats.checkedInStudents,

                    dashboardStats.checkedOutStudents,

                ],

                backgroundColor: [
                    "#3b82f6",
                    "#f59e0b",
                ],

            }],

        },

        options: {

            responsive: true,

            plugins: {

                legend: {
                    position: "bottom",
                },

            },

        },

    });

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
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${adminToken}`,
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

            showToast(
                data.message || "Could not confirm booking",
                "error"
            );

            return;
        }

        allBookings = allBookings.map((booking) =>
            booking._id === id
                ? data.booking
                : booking
        );

        displayBookings(allBookings);

        await loadDashboardStats();

        updateDashboard();

        showToast(
            `Booking confirmed successfully. Room ${data.booking.assignedRoom} assigned.`,
            "success"
        );

    } catch (error) {

        console.error(
            "Confirm booking error:",
            error
        );

        showToast(
            "Could not confirm booking",
            "error"
        );

    }

}


// ================= CHECK IN BOOKING =================

async function checkInBooking(id) {

    const confirmCheckIn = confirm(
        "Check in this student to the assigned room?"
    );

    if (!confirmCheckIn) {
        return;
    }

    try {

        const response = await fetch(
            `/api/bookings/${id}/check-in`,
            {
                method: "POST",

                headers: {
                    Authorization: `Bearer ${adminToken}`,
                },
            }
        );

        if (handleUnauthorized(response)) {
            return;
        }

        const data = await response.json();

        if (!data.success) {

            showToast(
                data.message || "Could not check in student",
                "error"
            );

            return;
        }

        // Reload dashboard data
        await loadBookings();

        showToast(
            `Check-in successful. ${data.student.name} checked into Room ${data.student.roomNumber}.`,
            "success"
        );

    } catch (error) {

        console.error(
            "Check-in error:",
            error
        );

        showToast(
            "Could not check in student",
            "error"
        );

    }

}

// ================= DELETE BOOKING =================

async function deleteBooking(id) {

    if (!id) {
        return;
    }

    closeDeleteModal();

    try {

        const response = await fetch(
            `/api/bookings/${id}`,
            {
                method: "DELETE",

                headers: {
                    Authorization: `Bearer ${adminToken}`,
                },
            }
        );

        if (handleUnauthorized(response)) {
            return;
        }

        const data = await response.json();

        if (!data.success) {

            showToast(
                data.message || "Could not delete booking",
                "error"
            );

            return;
        }

        allBookings = allBookings.filter(
            (booking) => booking._id !== id
        );

        displayBookings(allBookings);

        await loadDashboardStats();

        updateDashboard();

        showToast(
            "Booking deleted successfully",
            "success"
        );
       deleteBookingId = null;
    } catch (error) {

        console.error(
            "Delete error:",
            error
        );

        showToast(
            "Could not delete booking",
            "error"
        );
        deleteBookingId = null;
    }

}


// ================= START DASHBOARD =================

loadBookings();