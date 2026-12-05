import express from "express";
import { registerUser, signupUser, loginUser } from "../controllers/auth.controller.js";
const router = express.Router();
router.post("/signup", signupUser);
router.post("/register", registerUser);
router.post("/login", loginUser);

export default router;