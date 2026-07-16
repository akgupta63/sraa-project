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

let allStudents = [];
let selectedStudentStatus = "All";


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


// ================= LOAD STUDENTS =================

async function loadStudents() {
    try {
        const response = await fetch("/api/students", {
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
                data.message || "Could not fetch students"
            );
        }

        allStudents = data.students;

        filterAndSearchStudents();

    } catch (error) {
        console.error(
            "Error loading students:",
            error
        );

        document.getElementById(
            "studentTableBody"
        ).innerHTML = `
            <tr>
                <td colspan="9">
                    Could not load students
                </td>
            </tr>
        `;
    }
}


// ================= DISPLAY STUDENTS =================

function displayStudents(students) {
    const table = document.getElementById(
        "studentTableBody"
    );

    table.innerHTML = "";

    if (students.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="9">
                    No students found
                </td>
            </tr>
        `;

        return;
    }

    students.forEach((student) => {
        const checkInDate = student.checkInDate
            ? new Date(
                student.checkInDate
              ).toLocaleDateString("en-IN")
            : "-";

        const checkOutDate = student.checkOutDate
            ? new Date(
                student.checkOutDate
              ).toLocaleDateString("en-IN")
            : "-";

        const statusClass =
            student.status === "Checked In"
                ? "status-confirmed"
                : "status-pending";

        const checkOutButton =
            student.status === "Checked In"
                ? `
                    <button
                        class="checkout-btn"
                        onclick="checkOutStudent('${student._id}')"
                    >
                        Check Out
                    </button>
                  `
                : `
                    <span>
                        Completed
                    </span>
                  `;

        table.innerHTML += `
            <tr>

                <td>
                    ${student.name}
                </td>

                <td>
                    ${student.phone}
                </td>

                <td>
                    ${student.email}
                </td>

                <td>
                    <strong>
                        ${student.roomNumber}
                    </strong>
                </td>

                <td>
                    ${student.roomType}
                </td>

                <td>
                    ${checkInDate}
                </td>

                <td>
                    ${checkOutDate}
                </td>

                <td>
                    <span class="status ${statusClass}">
                        ${student.status}
                    </span>
                </td>

                <td>
                    ${checkOutButton}
                </td>

            </tr>
        `;
    });
}


// ================= FILTER AND SEARCH STUDENTS =================

function filterAndSearchStudents() {
    const searchValue = document
        .getElementById("searchStudent")
        .value
        .toLowerCase()
        .trim();

    const filteredStudents = allStudents.filter(
        (student) => {
            const matchesStatus =
                selectedStudentStatus === "All" ||
                student.status === selectedStudentStatus;

            const matchesSearch =
                student.name
                    .toLowerCase()
                    .includes(searchValue) ||

                student.email
                    .toLowerCase()
                    .includes(searchValue) ||

                student.phone
                    .toLowerCase()
                    .includes(searchValue) ||

                student.roomNumber
                    .toLowerCase()
                    .includes(searchValue) ||

                student.roomType
                    .toLowerCase()
                    .includes(searchValue) ||

                student.status
                    .toLowerCase()
                    .includes(searchValue);

            return matchesStatus && matchesSearch;
        }
    );

    displayStudents(filteredStudents);
}


// ================= SEARCH STUDENTS =================

document
    .getElementById("searchStudent")
    .addEventListener(
        "input",
        filterAndSearchStudents
    );


// ================= STUDENT STATUS FILTER =================

document
    .querySelectorAll(".student-filter-btn")
    .forEach((button) => {
        button.addEventListener(
            "click",
            function () {
                selectedStudentStatus =
                    this.dataset.status;

                document
                    .querySelectorAll(
                        ".student-filter-btn"
                    )
                    .forEach((filterButton) => {
                        filterButton.classList.remove(
                            "active"
                        );
                    });

                this.classList.add("active");

                filterAndSearchStudents();
            }
        );
    });


// ================= CHECK OUT STUDENT =================

async function checkOutStudent(id) {
    const confirmCheckOut = confirm(
        "Are you sure you want to check out this student?"
    );

    if (!confirmCheckOut) {
        return;
    }

    try {
        const response = await fetch(
            `/api/students/${id}/check-out`,
            {
                method: "PATCH",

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
                "Could not check out student"
            );

            return;
        }

        allStudents = allStudents.map(
            (student) =>
                student._id === id
                    ? data.student
                    : student
        );

        filterAndSearchStudents();

        alert(
            `${data.student.name} checked out successfully. Room ${data.student.roomNumber} is now available.`
        );

    } catch (error) {
        console.error(
            "Check-out error:",
            error
        );

        alert(
            "Could not check out student"
        );
    }
}


// ================= START STUDENT PAGE =================

loadStudents();