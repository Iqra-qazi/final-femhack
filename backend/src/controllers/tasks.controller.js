import { runTask } from "../services/llm.js";
import Task from "../models/Task.js";
import { readFile } from "node:fs/promises";
import { unlink } from "node:fs/promises";

async function removeUpload(file) {
    if (!file) return;
    try {
        await unlink(file.path);
    } catch (error) {
        console.error("Could not remove temporary upload:", error.message);
    }
}

async function runTaskRequest(req, res) {
    const input = req.body?.input;
    if (typeof input !== "string" || !input.trim()) {
        await removeUpload(req.file);
        return res.status(400).json({ error: "Please enter some text before submitting." });
    }

    let image;
    if (req.file) {
        try {
            const imageData = await readFile(req.file.path);
            image = {
                data: imageData.toString("base64"),
                mediaType: req.file.mimetype
            };
        } catch (error) {
            await removeUpload(req.file);
            console.error("Could not read uploaded image:", error);
            return res.status(500).json({ error: "The uploaded image could not be read. Please try again." });
        }
    }

    let result;
    try {
        // Add task-specific prompt handling here when the task is defined.
        result = await runTask(input.trim(), "You are a helpful assistant. Respond clearly and concisely.", image);
    } catch (error) {
        await removeUpload(req.file);
        console.error("Task request failed:", error);
        if (error?.status === 429) {
            return res.status(429).json({ error: "The AI service is busy. Please try again shortly." });
        }
        if (error?.status === 503) {
            return res.status(503).json({ error: error.message });
        }
        if (error?.name === "APIConnectionTimeoutError") {
            return res.status(504).json({ error: "The AI service took too long to respond. Please try again." });
        }
        return res.status(502).json({ error: "The AI service could not complete your request. Please try again." });
    }

    try {
        const task = await Task.create({
            input: input.trim(),
            result,
            imagePath: req.file ? `/uploads/${req.file.filename}` : undefined
        });
        return res.status(200).json({ result, id: task._id.toString() });
    } catch (error) {
        await removeUpload(req.file);
        console.error("Could not save task:", error);
        return res.status(500).json({ error: "The task result could not be saved. Check the database connection and try again." });
    }
}

async function getTasks(req, res) {
    try {
        const tasks = await Task.find()
            .sort({ createdAt: -1 })
            .limit(20)
            .select("input result imagePath createdAt")
            .lean();
        return res.status(200).json({ tasks });
    } catch (error) {
        console.error("Could not load task history:", error);
        return res.status(500).json({ error: "Task history could not be loaded. Check the database connection and try again." });
    }
}

export { runTaskRequest, getTasks };
