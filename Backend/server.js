require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const customerRoutes = require("./routes/customerRoutes")
const repairRoutes = require("./routes/repairRoutes");
const repairByIdRoutes = require("./routes/repairByIdRoutes");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");

const app = express();

const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim().replace(/\/$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow server-to-server / curl requests with no origin header
      if (!origin || allowedOrigins.includes(origin.replace(/\/$/, ""))) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);
app.use(express.json())
app.use("/api/customers" , customerRoutes);
app.use("/api/customers", repairRoutes);
app.use("/api/repairs", repairByIdRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);

app.get("/", (req, res) => {
  res.send("Welcome to the ServiceHub API");
});

app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "ServiceHub API is healthy",
  });
});

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`ServiceHub server is running on port ${PORT}`);
    });
  } catch (error) {
    console.log("Server Startup Failed:", error.message);
    process.exit(1);
  }
};

startServer();
