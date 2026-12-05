import express from "express";
import multer from "multer";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { config } from "../config/env.js";
import { getTasks, runTaskRequest } from "../controllers/tasks.controller.js";

const router = express.Router();
const allowedTypes = new Map([
    [".jpg", "image/jpeg"],
    [".jpeg", "image/jpeg"],
    [".png", "image/png"],
    [".webp", "image/webp"]
]);
const storage = multer.diskStorage({
    // Replace local disk storage with Cloudinary or S3 here if needed.
    destination(req, file, callback) {
        callback(null, config.uploadDir);
    },
    filename(req, file, callback) {
        const extension = path.extname(file.originalname).toLowerCase();
        callback(null, `${randomUUID()}${extension}`);
    }
});
mkdirSync(config.uploadDir, { recursive: true });
const upload = multer({
    storage,
    limits: { fileSize: config.maxUploadBytes, files: 1 },
    fileFilter(req, file, callback) {
        const extension = path.extname(file.originalname).toLowerCase();
        if (allowedTypes.get(extension) !== file.mimetype) {
            const error = new Error("Image must be a JPG, PNG, or WebP file.");
            error.status = 400;
            return callback(error);
        }
        return callback(null, true);
    }
});

router.get("/", getTasks);
router.post("/run", upload.single("image"), runTaskRequest);
router.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        const message = error.code === "LIMIT_FILE_SIZE"
            ? `Image must be no larger than ${config.maxUploadMb} MB.`
            : 'Provide no more than one image in the "image" field.';
        return res.status(400).json({ error: message });
    }
    if (error.status === 400) {
        return res.status(400).json({ error: error.message });
    }
    return next(error);
});

export default router;
