import express from "express";

import {
  getMaintenanceTasks,
  getMaintenanceTask,
  createMaintenanceTaskHandler,
  updateMaintenanceTaskHandler,
  deleteMaintenanceTaskHandler,
} from "../controllers/maintenanceController.js";

const router = express.Router();

router.get("/", getMaintenanceTasks);
router.get("/:id", getMaintenanceTask);
router.post("/", createMaintenanceTaskHandler);
router.put("/:id", updateMaintenanceTaskHandler);
router.delete("/:id", deleteMaintenanceTaskHandler);

export default router;
