import fsSync from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverRoot = path.resolve(__dirname, "../..");

const dataDir = path.isAbsolute(process.env.DATA_DIR || "")
  ? process.env.DATA_DIR
  : path.resolve(serverRoot, process.env.DATA_DIR || "data");

const dataFile = path.resolve(dataDir, "analyses.json");
let writeQueue = Promise.resolve();

async function ensureStore() {
  await fs.mkdir(dataDir, { recursive: true });

  if (!fsSync.existsSync(dataFile)) {
    await fs.writeFile(dataFile, "[]", "utf8");
  }
}

async function readStore() {
  await ensureStore();
  const raw = await fs.readFile(dataFile, "utf8");

  if (!raw.trim()) {
    return [];
  }

  const parsed = JSON.parse(raw);

  if (!Array.isArray(parsed)) {
    throw new Error("Local analysis store is invalid. Expected an array.");
  }

  return parsed;
}

async function writeStore(items) {
  await ensureStore();
  await fs.writeFile(dataFile, `${JSON.stringify(items, null, 2)}\n`, "utf8");
}

function publicListItem(analysis) {
  const { jobDescription, resumePreview, ...rest } = analysis;
  return rest;
}

export function getStorageStatus() {
  const exists = fsSync.existsSync(dataFile);
  const sizeBytes = exists ? fsSync.statSync(dataFile).size : 0;

  return {
    type: "local-json",
    dataFile,
    exists,
    sizeBytes
  };
}

export async function saveAnalysis(payload) {
  const now = new Date().toISOString();
  const analysis = {
    id: randomUUID(),
    ...payload,
    createdAt: now,
    updatedAt: now
  };

  writeQueue = writeQueue.then(async () => {
    const analyses = await readStore();
    analyses.unshift(analysis);
    await writeStore(analyses);
  });

  await writeQueue;
  return analysis;
}

export async function listSavedAnalyses(limit = 25) {
  const analyses = await readStore();
  return analyses
    .sort((left, right) => new Date(right.createdAt) - new Date(left.createdAt))
    .slice(0, limit)
    .map(publicListItem);
}

export async function getSavedAnalysis(id) {
  const analyses = await readStore();
  return analyses.find((analysis) => analysis.id === id) || null;
}

export async function deleteSavedAnalysis(id) {
  let deleted = null;

  writeQueue = writeQueue.then(async () => {
    const analyses = await readStore();
    const nextAnalyses = analyses.filter((analysis) => {
      if (analysis.id === id) {
        deleted = analysis;
        return false;
      }

      return true;
    });

    await writeStore(nextAnalyses);
  });

  await writeQueue;
  return deleted;
}
