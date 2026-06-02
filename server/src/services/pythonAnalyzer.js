import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { httpError } from "../utils/httpError.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const analyzerPath = path.resolve(__dirname, "../../../ai-service/analyzer.py");

export function getAnalyzerInfo() {
  return {
    pythonBin: process.env.PYTHON_BIN || "python",
    scriptPath: analyzerPath,
    available: fs.existsSync(analyzerPath)
  };
}

export function runResumeAnalyzer(payload) {
  return new Promise((resolve, reject) => {
    const pythonBin = process.env.PYTHON_BIN || "python";
    const timeoutMs = Number(process.env.ANALYZER_TIMEOUT_MS || 120000);
    const child = spawn(pythonBin, [analyzerPath], {
      stdio: ["pipe", "pipe", "pipe"]
    });

    let stdout = "";
    let stderr = "";
    let settled = false;

    function rejectOnce(error) {
      if (settled) {
        return;
      }
      settled = true;
      reject(error);
    }

    const timer = setTimeout(() => {
      child.kill("SIGTERM");
      rejectOnce(httpError(504, "Python analyzer timed out. Try a shorter resume or job description."));
    }, timeoutMs);

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    child.on("error", (error) => {
      clearTimeout(timer);
      rejectOnce(httpError(502, "Could not start the Python analyzer.", error.message));
    });

    child.on("close", (code) => {
      clearTimeout(timer);

      if (settled) {
        return;
      }

      if (code !== 0) {
        rejectOnce(
          httpError(
            502,
            "Python analyzer failed while processing the resume.",
            stderr || stdout || `Exit code ${code}`
          )
        );
        return;
      }

      try {
        const result = JSON.parse(stdout);
        settled = true;
        resolve(result);
      } catch (error) {
        rejectOnce(
          httpError(
            502,
            "Python analyzer returned invalid JSON.",
            `${error.message}\nSTDERR:\n${stderr}\nSTDOUT:\n${stdout.slice(0, 1000)}`
          )
        );
      }
    });

    child.stdin.write(JSON.stringify(payload));
    child.stdin.end();
  });
}
