import { Router } from "express";
import * as reservationController from "../controllers/reservationController.js";

const router = Router();

router.get("/", reservationController.getReservations);
router.get("/:id", reservationController.getReservation);
router.post("/", reservationController.createReservation);
router.put("/:id", reservationController.updateReservation);
router.delete("/:id", reservationController.deleteReservation);

export default router;
