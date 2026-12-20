import express from "express";

import {
  getIssues,
  getIssue,
  createIssue,
  returnUnit,
} from "../controllers/issueController.js";

const router = express.Router();

router.get("/", getIssues);
router.get("/:id", getIssue);
router.post("/", createIssue);
router.post("/:id/return", returnUnit);

export default router;
