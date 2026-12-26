import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const storageRoot = fileURLToPath(new URL("../../storage/", import.meta.url));
const contentTypes = new Map([
  ["application/pdf", { extension: ".pdf", signature: (buffer) => buffer.subarray(0, 5).toString() === "%PDF-" }],
  ["image/jpeg", { extension: ".jpg", signature: (buffer) => buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff }],
  ["image/png", { extension: ".png", signature: (buffer) => buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) }],
]);

export function validatePrescriptionDocument(file) {
  const type = contentTypes.get(file.mimetype);
  if (!type || !type.signature(file.buffer)) {
    return {
      valid: false,
      message: "Upload a valid PDF, JPEG, or PNG prescription document.",
    };
  }
  return { valid: true };
}

export async function savePrescriptionDocument({ buffer, originalFilename, contentType }) {
  const type = contentTypes.get(contentType);
  if (!type) throw new Error("Unsupported prescription document content type.");

  const key = `prescriptions/${randomUUID()}${type.extension}`;
  const absolutePath = path.join(storageRoot, ...key.split("/"));
  await mkdir(path.dirname(absolutePath), { recursive: true });
  await writeFile(absolutePath, buffer, { flag: "wx" });

  return key;
}

export async function removePrescriptionDocument(storageKey) {
  if (!/^prescriptions\/[0-9a-f-]{36}\.(pdf|jpg|png)$/i.test(storageKey)) {
    throw new Error("Invalid prescription document storage key.");
  }
  const absolutePath = path.join(storageRoot, ...storageKey.split("/"));
  await rm(absolutePath, { force: true });
}

export const prescriptionDocumentStorage = {
  savePrescriptionDocument,
  removePrescriptionDocument,
};
