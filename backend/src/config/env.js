import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
dotenv.config({ path: path.join(backendRoot, ".env") });


const mongoUri = process.env.MONGODB_URI?.trim();
if (!mongoUri) {
    throw new Error("MONGODB_URI is required. Add it to backend/.env before starting the server.");
}

const maxTokens = Number.parseInt(process.env.MAX_TOKENS || "1000", 10);
if (!Number.isInteger(maxTokens) || maxTokens < 1) {
    throw new Error("MAX_TOKENS must be a positive integer.");
}

const maxUploadMb = Number.parseFloat(process.env.MAX_UPLOAD_MB || "5");
if (!Number.isFinite(maxUploadMb) || maxUploadMb <= 0) {
    throw new Error("MAX_UPLOAD_MB must be a positive number.");
}

const port = Number.parseInt(process.env.PORT || "8000", 10);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be a valid port number.");
}

const configuredUploadDir = process.env.UPLOAD_DIR || "uploads";

export const config = {
    anthropicApiKey: process.env.ANTHROPIC_API_KEY?.trim() || null,
    modelName: process.env.MODEL_NAME || "claude-sonnet-5-5",
    maxTokens,
    port,
    mongoUri,
    allowedOrigins: (process.env.ALLOWED_ORIGINS || "http://localhost:3000,http://localhost:5173")
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean),
    maxUploadMb,
    maxUploadBytes: Math.floor(maxUploadMb * 1024 * 1024),
    uploadDir: process.env.VERCEL
        ? path.resolve("/tmp", configuredUploadDir)
        : path.resolve(backendRoot, configuredUploadDir)
};
