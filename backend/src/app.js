import express from "express";
import authRoutes from "./routes/auth.routes.js";
import cookieParser from "cookie-parser";
import cors from "cors";
import { config } from "./config/env.js";
import connectDB from "./config/db.js";
import taskRoutes from "./routes/tasks.routes.js";

const app = express();
const frontendUrl = process.env.FRONTEND_URL?.trim() || "*";

app.use(cors({ origin: frontendUrl }));
app.use(express.json());
app.use(cookieParser());
app.use(async (req, res, next) => {
    try {
        await connectDB();
        return next();
    } catch (error) {
        console.error("Could not connect to MongoDB:", error.message);
        return res.status(503).json({ error: "Database connection unavailable." });
    }
});

app.use("/uploads", express.static(config.uploadDir));

app.get("/", (req, res) => {
    return res.status(200).send("API running");
});

app.get("/health", (req, res) => {
    return res.status(200).json({ status: "ok" });
});

app.use("/tasks", taskRoutes);
app.use("/api/auth", authRoutes);

app.use((req, res) => {
    return res.status(404).json({ error: "Route not found." });
});

app.use((error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }
    const status = Number.isInteger(error.status) ? error.status : 500;
    const message = status === 400
        ? "Invalid request body."
        : status === 403
            ? "Origin is not allowed by CORS."
            : "An unexpected server error occurred.";
    return res.status(status).json({ error: message });
});

export default app;
