const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");

// Booking Model
const Booking = require("./models/Booking");

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Serve frontend files
app.use(express.static(path.join(__dirname, "public")));

// ================= TEST API =================
app.get("/api/test", (req, res) => {
  res.json({
    message: "Sraa Hostel Backend is Working 🚀",
  });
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
app.get("/api/bookings", async (req, res) => {
  try {
    const bookings = await Booking.find().sort({
      createdAt: -1,
    });

    res.status(200).json({
      success: true,
      bookings,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Could not fetch bookings",
      error: error.message,
    });
  }
});

// ================= DELETE BOOKING =================
app.delete("/api/bookings/:id", async (req, res) => {
  try {
    await Booking.findByIdAndDelete(req.params.id);

    res.json({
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
});

// ================= MONGODB CONNECTION =================
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB Connected Successfully");
  })
  .catch((error) => {
    console.log("MongoDB Connection Error:", error.message);
  });

// ================= SERVER =================
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Sraa Hostel Server running on port ${PORT}`);
});