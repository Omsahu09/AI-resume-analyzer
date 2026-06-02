import { Router } from "express";
import {
  analyzeResume,
  deleteAnalysis,
  getAnalysis,
  listAnalyses
} from "../controllers/analyzeController.js";
import { upload } from "../middleware/upload.js";

const router = Router();

router.post("/analyze", upload.single("resume"), analyzeResume);
router.get("/analyses", listAnalyses);
router.get("/analyses/:id", getAnalysis);
router.delete("/analyses/:id", deleteAnalysis);

export default router;
