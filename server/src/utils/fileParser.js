import fs from "node:fs/promises";
import path from "node:path";
import mammoth from "mammoth";
import pdfParse from "pdf-parse";
import { httpError } from "./httpError.js";

function normalizeText(text) {
  return text
    .replace(/\r/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function parseResumeFile(file) {
  if (!file) {
    throw httpError(400, "Resume file is required.");
  }

  const extension = path.extname(file.originalname).toLowerCase();

  if (extension === ".pdf") {
    const buffer = await fs.readFile(file.path);
    const result = await pdfParse(buffer);
    const text = normalizeText(result.text || "");

    if (text.length < 80) {
      throw httpError(422, "Could not extract enough text from this PDF. Try a text-based PDF or DOCX file.");
    }

    return {
      text,
      meta: {
        type: "pdf",
        pages: result.numpages || null,
        originalName: file.originalname,
        size: file.size
      }
    };
  }

  if (extension === ".docx") {
    const result = await mammoth.extractRawText({ path: file.path });
    const text = normalizeText(result.value || "");

    if (text.length < 80) {
      throw httpError(422, "Could not extract enough text from this DOCX file.");
    }

    return {
      text,
      meta: {
        type: "docx",
        originalName: file.originalname,
        size: file.size,
        warnings: result.messages || []
      }
    };
  }

  throw httpError(415, "Unsupported file type. Upload a PDF or DOCX resume.");
}
