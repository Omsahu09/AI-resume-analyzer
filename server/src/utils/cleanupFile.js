import fs from "node:fs/promises";

export async function cleanupFile(filePath) {
  if (!filePath) {
    return;
  }

  try {
    await fs.unlink(filePath);
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.warn(`Could not delete temporary upload ${filePath}: ${error.message}`);
    }
  }
}
