import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import analysisRoutes from "./routes/analysisRoutes.js";
import { getStorageStatus } from "./services/analysisStore.js";
import { getAnalyzerInfo } from "./services/pythonAnalyzer.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";

const app = express();

const allowedOrigins = process.env.CLIENT_ORIGIN
  ? process.env.CLIENT_ORIGIN.split(",").map((origin) => origin.trim())
  : ["http://localhost:5173"];

app.use(
  helmet({
    crossOriginResourcePolicy: false
  })
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error("The request origin is not allowed by CORS."));
    }
  })
);

app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));
app.use(morgan("dev"));

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    service: "AI Resume Analyzer API",
    storage: getStorageStatus(),
    analyzer: getAnalyzerInfo()
  });
});

app.use("/api", analysisRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
