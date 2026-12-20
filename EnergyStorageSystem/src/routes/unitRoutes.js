import { Router } from "express";
import * as unitController from "../controllers/unitController.js";

const router = Router();

router.get("/", unitController.getUnits);
router.get("/:id", unitController.getUnit);
router.post("/", unitController.createUnit);
router.put("/:id", unitController.updateUnit);
router.delete("/:id", unitController.deleteUnit);

export default router;
