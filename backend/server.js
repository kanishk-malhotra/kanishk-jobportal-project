// --------------------------------------
// Imports
// --------------------------------------
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
require("dotenv").config();

const app = express();


// --------------------------------------
// Create upload folders (safe for Docker)
// --------------------------------------
const uploadsDir = path.join(__dirname, "uploads");
const resumesDir = path.join(uploadsDir, "resumes");

[uploadsDir, resumesDir].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log(`📁 Created directory: ${dir}`);
  }
});


// --------------------------------------
// Middleware
// --------------------------------------
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "*",
    credentials: true,
  })
);

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Static folder
app.use("/uploads", express.static(uploadsDir));

// Request logger
app.use((req, res, next) => {
  console.log(`[${req.method}] ${req.originalUrl}`);
  next();
});


// --------------------------------------
// Routes
// --------------------------------------
app.use("/api/auth", require("./routes/auth"));
app.use("/api/users", require("./routes/users"));
app.use("/api/jobs", require("./routes/jobs"));

// Quick test route
app.get("/api/test", (req, res) => {
  res.json({ status: "OK", time: new Date().toISOString() });
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    database: mongoose.connection.readyState === 1 ? "Connected" : "Disconnected",
  });
});

// Root
app.get("/", (req, res) => {
  res.json({
    message: "Job Portal API",
    version: "1.0.0",
  });
});


// --------------------------------------
// 404 Handler
// --------------------------------------
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
  });
});


// --------------------------------------
// Error Handler
// --------------------------------------
app.use((err, req, res, next) => {
  console.error("🔥 ERROR:", err);
  res.status(500).json({
    success: false,
    message: "Internal server error",
    error: process.env.NODE_ENV === "development" ? err.message : undefined,
  });
});


// --------------------------------------
// MongoDB Connection
// --------------------------------------
async function connectDB() {
  const mongoURL = process.env.MONGO_URL;

  if (!mongoURL) {
    console.error("❌ MONGO_URL missing in environment!");
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoURL);
    console.log("✅ MongoDB Connected");
  } catch (error) {
    console.error("❌ MongoDB Connection Error:", error.message);
    setTimeout(connectDB, 5000); // retry every 5 seconds
  }
}

mongoose.connection.on("error", (err) => {
  console.error("❌ MongoDB Error:", err.message);
});


// --------------------------------------
// Start server AFTER DB connects
// --------------------------------------
async function startServer() {
  await connectDB();

  const PORT = process.env.PORT || 5000;

  app.listen(PORT, () => {
    console.log(`🚀 Server running at port ${PORT}`);
  });
}

startServer();
