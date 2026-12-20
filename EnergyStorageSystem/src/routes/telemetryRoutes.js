import { Router } from "express";
import * as telemetryController from "../controllers/telemetryController.js";

const router = Router();

router.get("/", telemetryController.getTelemetry);
router.get("/:id", telemetryController.getTelemetryById);
router.post("/", telemetryController.createTelemetry);

export default router;
