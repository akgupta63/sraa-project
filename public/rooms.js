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

const roomForm = document.getElementById("roomForm");
const roomId = document.getElementById("roomId");
const roomNumber = document.getElementById("roomNumber");
const roomType = document.getElementById("roomType");
const roomPrice = document.getElementById("roomPrice");
const roomAvailability =
    document.getElementById("roomAvailability");

const roomSubmitBtn =
    document.getElementById("roomSubmitBtn");

const cancelEditBtn =
    document.getElementById("cancelEditBtn");

const roomMessage =
    document.getElementById("roomMessage");

const roomTableBody =
    document.getElementById("roomTableBody");

let allRooms = [];


function logoutAdmin() {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminUsername");

    window.location.href = "/admin-login.html";
}


function handleUnauthorized(response) {
    if (response.status === 401) {
        logoutAdmin();
        return true;
    }

    return false;
}


// ================= LOAD ROOMS =================

async function loadRooms() {
    try {
        const response = await fetch("/api/rooms", {
            headers: {
                Authorization: `Bearer ${adminToken}`,
            },
        });

        if (handleUnauthorized(response)) {
            return;
        }

        const data = await response.json();

        if (!data.success) {
            throw new Error(data.message);
        }

        allRooms = data.rooms;

        displayRooms();

    } catch (error) {
        console.error("Load rooms error:", error);

        roomTableBody.innerHTML = `
            <tr>
                <td colspan="7">
                    Could not load rooms
                </td>
            </tr>
        `;
    }
}


// ================= DISPLAY ROOMS =================

function displayRooms() {

    roomTableBody.innerHTML = "";

    if (allRooms.length === 0) {

        roomTableBody.innerHTML = `
            <tr>
                <td colspan="7">
                    No rooms found
                </td>
            </tr>
        `;

        return;
    }

    allRooms.forEach((room) => {

        const availabilityClass =
            room.availability === "Available"
                ? "room-available"
                : "room-occupied";

        const studentName =
            room.currentStudent
                ? room.currentStudent.name
                : "Not Assigned";

        const checkInDate =
            room.currentStudent
                ? new Date(
                    room.currentStudent.checkInDate
                  ).toLocaleDateString("en-IN")
                : "-";

        roomTableBody.innerHTML += `
            <tr>

                <td>${room.roomNumber}</td>

                <td>${room.roomType}</td>

                <td>₹${room.price}</td>

                <td>
                    <span class="room-status ${availabilityClass}">
                        ${room.availability}
                    </span>
                </td>

                <td>
                    <strong>${studentName}</strong>
                </td>

                <td>
                    ${checkInDate}
                </td>

                <td>

                    <button
                        class="edit-btn"
                        onclick="editRoom('${room._id}')"
                    >
                        Edit
                    </button>

                    <button
                        class="delete-btn"
                        onclick="deleteRoom('${room._id}')"
                    >
                        Delete
                    </button>

                </td>

            </tr>
        `;
    });

}


// ================= ADD / UPDATE ROOM =================

roomForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const currentRoomId = roomId.value;

    const roomData = {
        roomNumber: roomNumber.value.trim(),
        roomType: roomType.value,
        price: Number(roomPrice.value),
        availability: roomAvailability.value,
    };

    const isEditing = Boolean(currentRoomId);

    const apiUrl = isEditing
        ? `/api/rooms/${currentRoomId}`
        : "/api/rooms";

    const requestMethod = isEditing
        ? "PUT"
        : "POST";

    roomMessage.textContent = isEditing
        ? "Updating room..."
        : "Adding room...";

    try {
        const response = await fetch(apiUrl, {
            method: requestMethod,

            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${adminToken}`,
            },

            body: JSON.stringify(roomData),
        });

        if (handleUnauthorized(response)) {
            return;
        }

        const data = await response.json();

        if (!data.success) {
            roomMessage.textContent = data.message;
            return;
        }

        roomMessage.textContent = data.message;

        resetRoomForm();

        await loadRooms();

    } catch (error) {
        console.error("Room save error:", error);

        roomMessage.textContent =
            "Could not save room";
    }
});


// ================= EDIT ROOM =================

function editRoom(id) {
    const room = allRooms.find(
        (currentRoom) => currentRoom._id === id
    );

    if (!room) {
        return;
    }

    roomId.value = room._id;
    roomNumber.value = room.roomNumber;
    roomType.value = room.roomType;
    roomPrice.value = room.price;
    roomAvailability.value = room.availability;

    roomSubmitBtn.textContent = "Update Room";

    cancelEditBtn.style.display = "block";

    roomMessage.textContent =
        `Editing room ${room.roomNumber}`;

    window.scrollTo({
        top: 0,
        behavior: "smooth",
    });
}


// ================= CANCEL EDIT =================

cancelEditBtn.addEventListener("click", () => {
    resetRoomForm();

    roomMessage.textContent =
        "Room editing cancelled";
});


// ================= RESET FORM =================

function resetRoomForm() {
    roomForm.reset();

    roomId.value = "";

    roomSubmitBtn.textContent = "Add Room";

    cancelEditBtn.style.display = "none";
}


// ================= DELETE ROOM =================

async function deleteRoom(id) {
    const room = allRooms.find(
        (currentRoom) => currentRoom._id === id
    );

    const confirmDelete = confirm(
        `Are you sure you want to delete room ${
            room ? room.roomNumber : ""
        }?`
    );

    if (!confirmDelete) {
        return;
    }

    try {
        const response = await fetch(
            `/api/rooms/${id}`,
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
            throw new Error(data.message);
        }

        allRooms = allRooms.filter(
            (currentRoom) =>
                currentRoom._id !== id
        );

        displayRooms();

        roomMessage.textContent =
            "Room deleted successfully";

    } catch (error) {
        console.error("Delete room error:", error);

        roomMessage.textContent =
            "Could not delete room";
    }
}


// ================= START PAGE =================

loadRooms();