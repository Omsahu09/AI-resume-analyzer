import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, "../.env") });
dotenv.config();

const port = Number(process.env.PORT || 5000);
const { default: app } = await import("./app.js");

const server = app.listen(port, () => {
  console.log(`AI Resume Analyzer API running on http://localhost:${port}`);
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`Port ${port} is already in use. Kill the process and try again.`);
    process.exit(1);
  }
});
