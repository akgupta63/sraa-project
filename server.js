const XLSX = require("xlsx");
const PDFDocument = require("pdfkit");
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const Booking = require("./models/Booking");
const Admin = require("./models/Admin");
const Room = require("./models/Room");
const Student = require("./models/Student");

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

app.use(express.static(path.join(__dirname, "public")));


// ================= JWT AUTH MIDDLEWARE =================

const protectAdmin = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (
      !authHeader ||
      !authHeader.startsWith("Bearer ")
    ) {
      return res.status(401).json({
        success: false,
        message: "Admin authentication required",
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    req.admin = decoded;

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }
};


// ================= TEST API =================

app.get("/api/test", (req, res) => {
  res.json({
    message: "Sraa Hostel Backend is Working 🚀",
  });
});


// ================= CREATE FIRST ADMIN =================

app.post("/api/admin/setup", async (req, res) => {
  try {
    const adminExists = await Admin.findOne();

    if (adminExists) {
      return res.status(400).json({
        success: false,
        message: "Admin already exists",
      });
    }

    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: "Username and password are required",
      });
    }

    const hashedPassword = await bcrypt.hash(
      password,
      10
    );

    const admin = new Admin({
      username,
      password: hashedPassword,
    });

    await admin.save();

    res.status(201).json({
      success: true,
      message: "Admin created successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Admin setup failed",
      error: error.message,
    });
  }
});


// ================= ADMIN LOGIN =================

app.post("/api/admin/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    const admin = await Admin.findOne({
      username,
    });

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: "Invalid username or password",
      });
    }

    const passwordMatch = await bcrypt.compare(
      password,
      admin.password
    );

    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid username or password",
      });
    }

    const token = jwt.sign(
      {
        adminId: admin._id,
        username: admin.username,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "2h",
      }
    );

    res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      username: admin.username,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Login failed",
      error: error.message,
    });
  }
});


// ================= CREATE BOOKING =================

app.post("/api/bookings", async (req, res) => {
  try {
    const { name, email, phone, roomType } = req.body;

    const newBooking = new Booking({
      name,
      email,
      phone,
      roomType,
    });

    const savedBooking = await newBooking.save();

    res.status(201).json({
      success: true,
      message: "Booking saved successfully",
      booking: savedBooking,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Booking failed",
      error: error.message,
    });
  }
});


// ================= GET ALL BOOKINGS =================

app.get(
  "/api/bookings",
  protectAdmin,
  async (req, res) => {
    try {

      const bookings = await Booking.find().sort({
        createdAt: -1,
      });

      const bookingsWithRoomStatus = await Promise.all(

        bookings.map(async (booking) => {

          let roomOccupied = false;

          if (booking.assignedRoom) {

            const student = await Student.findOne({
              roomNumber: booking.assignedRoom,
              status: "Checked In",
            });

            roomOccupied = !!student;

          }

          return {
            ...booking.toObject(),
            roomOccupied,
          };

        })

      );

      res.status(200).json({
        success: true,
        bookings: bookingsWithRoomStatus,
      });

    } catch (error) {

      res.status(500).json({
        success: false,
        message: "Could not fetch bookings",
        error: error.message,
      });

    }
  }
);


// ================= UPDATE BOOKING STATUS =================

app.patch(
  "/api/bookings/:id/status",
  protectAdmin,
  async (req, res) => {
    try {

      const { status } = req.body;

      if (!["Pending", "Confirmed"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid booking status",
        });
      }

      const booking = await Booking.findById(
        req.params.id
      );

      if (!booking) {
        return res.status(404).json({
          success: false,
          message: "Booking not found",
        });
      }

      if (status === "Confirmed") {

        if (booking.status === "Confirmed") {
          return res.status(400).json({
            success: false,
            message: "Booking is already confirmed",
          });
        }

        // Sirf available room find karo
        const availableRoom = await Room.findOne(
          {
            roomType: booking.roomType,
            availability: "Available",
          },
          null,
          {
            sort: {
              roomNumber: 1,
            },
          }
        );

        if (!availableRoom) {
          return res.status(400).json({
            success: false,
            message: `No ${booking.roomType} room is available`,
          });
        }

        // Booking confirm karo
        booking.status = "Confirmed";
        booking.assignedRoom =
          availableRoom.roomNumber;

        await booking.save();
      }

      res.status(200).json({
        success: true,
        message:
          "Booking confirmed and room assigned successfully",
        booking,
      });

    } catch (error) {

      res.status(500).json({
        success: false,
        message: "Status update failed",
        error: error.message,
      });

    }
  }
);


// ================= CHECK IN BOOKING =================

app.post(
  "/api/bookings/:id/check-in",
  protectAdmin,
  async (req, res) => {
    try {
      const booking = await Booking.findById(req.params.id);

      if (!booking) {
        return res.status(404).json({
          success: false,
          message: "Booking not found",
        });
      }

      if (booking.status !== "Confirmed") {
        return res.status(400).json({
          success: false,
          message:
            "Only confirmed bookings can be checked in",
        });
      }

      if (!booking.assignedRoom) {
        return res.status(400).json({
          success: false,
          message:
            "No room is assigned to this booking",
        });
      }

      const existingStudent = await Student.findOne({
        roomNumber: booking.assignedRoom,
        status: "Checked In",
      });

      if (existingStudent) {
        return res.status(400).json({
          success: false,
          message:
            `Room ${booking.assignedRoom} is already occupied`,
        });
      }

      const student = new Student({
        name: booking.name,
        email: booking.email,
        phone: booking.phone,
        roomNumber: booking.assignedRoom,
        roomType: booking.roomType,
      });

      const savedStudent = await student.save();

      // Room ko Occupied mark karo
      await Room.findOneAndUpdate(
        { roomNumber: booking.assignedRoom },
        {
          availability: "Occupied",
        }
      );

      // Booking ko Check In ke baad complete mark karo
      booking.status = "Checked In";
      await booking.save();

      res.status(201).json({
        success: true,
        message: "Student checked in successfully",
        student: savedStudent,
      });

    } catch (error) {

      res.status(500).json({
        success: false,
        message: "Check-in failed",
        error: error.message,
      });

    }
  }
);


// ================= DELETE BOOKING =================

app.delete(
  "/api/bookings/:id",
  protectAdmin,
  async (req, res) => {
    try {
      const deletedBooking =
        await Booking.findByIdAndDelete(
          req.params.id
        );

      if (!deletedBooking) {
        return res.status(404).json({
          success: false,
          message: "Booking not found",
        });
      }

      res.status(200).json({
        success: true,
        message: "Booking Deleted Successfully",
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Delete Failed",
        error: error.message,
      });
    }
  }
);


// ======================================================
//                  STUDENT MANAGEMENT
// ======================================================


// ================= GET ALL STUDENTS =================

app.get(
  "/api/students",
  protectAdmin,
  async (req, res) => {
    try {
      const students = await Student.find().sort({
        createdAt: -1,
      });

      res.status(200).json({
        success: true,
        students,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Could not fetch students",
        error: error.message,
      });
    }
  }
);
// ================= CHECK OUT STUDENT =================

app.patch(
  "/api/students/:id/check-out",
  protectAdmin,
  async (req, res) => {
    try {
      const student = await Student.findById(
        req.params.id
      );

      if (!student) {
        return res.status(404).json({
          success: false,
          message: "Student not found",
        });
      }

      if (student.status === "Checked Out") {
        return res.status(400).json({
          success: false,
          message: "Student is already checked out",
        });
      }

      const room = await Room.findOne({
        roomNumber: student.roomNumber,
      });

      if (!room) {
        return res.status(404).json({
          success: false,
          message: "Assigned room not found",
        });
      }

      student.status = "Checked Out";
      student.checkOutDate = new Date();

      room.availability = "Available";

      await student.save();
      await room.save();

      res.status(200).json({
        success: true,
        message: "Student checked out successfully",
        student,
        room,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Check-out failed",
        error: error.message,
      });
    }
  }
);
// ======================================================
//                  DASHBOARD ANALYTICS
// ======================================================

app.get(
  "/api/dashboard/stats",
  protectAdmin,
  async (req, res) => {
    try {
      const totalRooms = await Room.countDocuments();

      const availableRooms =
        await Room.countDocuments({
          availability: "Available",
        });

      const occupiedRooms =
        await Room.countDocuments({
          availability: "Occupied",
        });

      const totalBookings =
        await Booking.countDocuments();

      const checkedInStudents =
        await Student.countDocuments({
          status: "Checked In",
        });

      const checkedOutStudents =
        await Student.countDocuments({
          status: "Checked Out",
        });

      res.status(200).json({
        success: true,

        stats: {
          totalRooms,
          availableRooms,
          occupiedRooms,
          totalBookings,
          checkedInStudents,
          checkedOutStudents,
        },
      });

    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Could not load dashboard stats",
        error: error.message,
      });
    }
  }
);
// ======================================================
//                  ROOM MANAGEMENT
// ======================================================


// ================= PUBLIC AVAILABLE ROOMS =================

app.get("/api/public/rooms", async (req, res) => {
  try {
    const rooms = await Room.find({
      availability: "Available",
    }).sort({
      roomNumber: 1,
    });

    res.status(200).json({
      success: true,
      rooms,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Could not fetch available rooms",
      error: error.message,
    });
  }
});


// ================= CREATE ROOM =================

app.post(
  "/api/rooms",
  protectAdmin,
  async (req, res) => {
    try {
      const {
        roomNumber,
        roomType,
        price,
        availability,
      } = req.body;

      if (
        !roomNumber ||
        !roomType ||
        price === undefined
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Room number, room type and price are required",
        });
      }

      const roomExists = await Room.findOne({
        roomNumber,
      });

      if (roomExists) {
        return res.status(400).json({
          success: false,
          message: "Room number already exists",
        });
      }

      const newRoom = new Room({
        roomNumber,
        roomType,
        price,
        availability,
      });

      const savedRoom = await newRoom.save();

      res.status(201).json({
        success: true,
        message: "Room added successfully",
        room: savedRoom,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Could not add room",
        error: error.message,
      });
    }
  }
);


// ================= GET ALL ROOMS =================

app.get(
  "/api/rooms",
  protectAdmin,
  async (req, res) => {
    try {

      const rooms = await Room.find().sort({
        roomNumber: 1,
      });

      const roomsWithStudents = await Promise.all(

        rooms.map(async (room) => {

          const currentStudent =
            await Student.findOne({
              roomNumber: room.roomNumber,
              status: "Checked In",
            }).select(
              "name phone checkInDate"
            );

          return {
            ...room.toObject(),
            currentStudent,
          };

        })

      );

      res.status(200).json({
        success: true,
        rooms: roomsWithStudents,
      });

    } catch (error) {

      res.status(500).json({
        success: false,
        message: "Could not fetch rooms",
        error: error.message,
      });

    }
  }
);


// ================= UPDATE ROOM =================

app.put(
  "/api/rooms/:id",
  protectAdmin,
  async (req, res) => {
    try {
      const {
        roomNumber,
        roomType,
        price,
        availability,
      } = req.body;

      const duplicateRoom = await Room.findOne({
        roomNumber,
        _id: {
          $ne: req.params.id,
        },
      });

      if (duplicateRoom) {
        return res.status(400).json({
          success: false,
          message: "Room number already exists",
        });
      }

      const updatedRoom =
        await Room.findByIdAndUpdate(
          req.params.id,
          {
            roomNumber,
            roomType,
            price,
            availability,
          },
          {
            new: true,
            runValidators: true,
          }
        );

      if (!updatedRoom) {
        return res.status(404).json({
          success: false,
          message: "Room not found",
        });
      }

      res.status(200).json({
        success: true,
        message: "Room updated successfully",
        room: updatedRoom,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Could not update room",
        error: error.message,
      });
    }
  }
);


// ================= DELETE ROOM =================

app.delete(
  "/api/rooms/:id",
  protectAdmin,
  async (req, res) => {
    try {
      const deletedRoom =
        await Room.findByIdAndDelete(
          req.params.id
        );

      if (!deletedRoom) {
        return res.status(404).json({
          success: false,
          message: "Room not found",
        });
      }

      res.status(200).json({
        success: true,
        message: "Room deleted successfully",
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Could not delete room",
        error: error.message,
      });
    }
  }
);

// ================= EXPORT BOOKINGS TO EXCEL =================

app.get("/api/export/excel", protectAdmin, async (req, res) => {
  try {
    const bookings = await Booking.find().lean();

    const data = bookings.map((b) => ({
      Name: b.name,
      Email: b.email,
      Phone: b.phone,
      RoomType: b.roomType,
      Status: b.status,
      AssignedRoom: b.assignedRoom || "-",
      Date: new Date(b.createdAt).toLocaleDateString(),
    }));

    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(data);

    XLSX.utils.book_append_sheet(workbook, worksheet, "Bookings");

    const buffer = XLSX.write(workbook, {
      type: "buffer",
      bookType: "xlsx",
    });

    res.setHeader(
      "Content-Disposition",
      "attachment; filename=Bookings.xlsx"
    );

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    res.send(buffer);
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
});


// ================= EXPORT BOOKINGS TO PDF =================

app.get("/api/export/pdf", protectAdmin, async (req, res) => {
  try {
    const bookings = await Booking.find();

    const doc = new PDFDocument({ margin: 40 });

    res.setHeader(
      "Content-Disposition",
      "attachment; filename=Bookings.pdf"
    );

    res.setHeader(
      "Content-Type",
      "application/pdf"
    );

    doc.pipe(res);

    doc.fontSize(20).text("Sraa Hostel Bookings Report", {
      align: "center",
    });

    doc.moveDown();

    bookings.forEach((b, index) => {
      doc
        .fontSize(11)
        .text(
          `${index + 1}. ${b.name}
Email : ${b.email}
Phone : ${b.phone}
Room : ${b.roomType}
Status : ${b.status}
Assigned : ${b.assignedRoom || "-"}
-----------------------------------------`
        );
    });

    doc.end();
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
});

// ================= MONGODB CONNECTION =================

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB Connected Successfully");
  })
  .catch((error) => {
    console.log(
      "MongoDB Connection Error:",
      error.message
    );
  });


// ================= SERVER =================

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(
    `Sraa Hostel Server running on port ${PORT}`
  );
});