import "dotenv/config";
import express from "express";
import cors from "cors";
import prisma from "./config/prisma.js";
import unitRoutes from "./routes/unitRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import reservationRoutes from "./routes/reservationRoutes.js";
import telemetryRoutes from "./routes/telemetryRoutes.js";
import maintenanceRoutes from "./routes/maintenanceRoutes.js";
import issueRoutes from "./routes/issueRoutes.js";

const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/units", unitRoutes);
app.use("/api/users", userRoutes);
app.use("/api/reservations", reservationRoutes);
app.use("/api/telemetry", telemetryRoutes);
app.use("/api/maintenance", maintenanceRoutes);
app.use("/api/issues", issueRoutes);

app.get("/", (req, res) => {
  res.json({
    message: "Energy Storage System API is running",
  });
});

app.get("/api/health", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.json({
      status: "OK",
      database: "Connected",
    });
  } catch (error) {
    console.error("Database connection error:", error);

    res.status(500).json({
      status: "ERROR",
      database: "Disconnected",
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
