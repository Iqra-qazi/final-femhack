import bcrypt from "bcryptjs";
import userModel from "../models/users.model.js";

function getPublicUser(user) {
    return {
        id: user._id.toString(),
        name: user.name,
        email: user.email
    };
}

function getAuthInput(body) {
    const input = body && typeof body === "object" ? body : {};
    return {
        name: typeof input.name === "string" ? input.name.trim() : "",
        username: typeof input.username === "string" ? input.username.trim() : "",
        email: typeof input.email === "string" ? input.email.trim().toLowerCase() : "",
        password: typeof input.password === "string" ? input.password : ""
    };
}

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

async function signupUser(req, res) {
    const { name, username, email, password } = getAuthInput(req.body);
    if (!name || !email || !password) {
        return res.status(400).json({ error: "Name, email, and password are required." });
    }
    if (!isValidEmail(email)) {
        return res.status(400).json({ error: "Enter a valid email address." });
    }
    if ([...password].length < 8) {
        return res.status(400).json({ error: "Password must be at least 8 characters." });
    }

    try {
        const passwordHash = await bcrypt.hash(password, 12);
        const user = await userModel.create({
            name,
            username: username || email,
            email,
            password: passwordHash
        });
        return res.status(201).json({
            message: "Account created successfully.",
            user: getPublicUser(user)
        });
    } catch (error) {
        if (error?.code === 11000) {
            const duplicateField = Object.keys(error.keyPattern || {})[0];
            const message = duplicateField === "username"
                ? "This username is already in use."
                : "An account with this email already exists.";
            return res.status(409).json({ error: message });
        }
        console.error("Could not create user:", error);
        return res.status(500).json({ error: "Could not create your account. Please try again." });
    }
}

async function registerUser(req, res) {
    const input = req.body && typeof req.body === "object" ? req.body : {};
    req.body = {
        ...input,
        name: typeof input.name === "string" ? input.name : input.username
    };
    return signupUser(req, res);
}

async function loginUser(req, res) {
    const { username, email, password } = getAuthInput(req.body);
    if ((!email && !username) || !password) {
        return res.status(400).json({ error: "Email and password are required." });
    }
    if (email && !isValidEmail(email)) {
        return res.status(400).json({ error: "Enter a valid email address." });
    }

    try {
        const user = await userModel.findOne(email ? { email } : { username }).select("+password");
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ error: "Invalid email or password." });
        }
        return res.status(200).json({
            message: "Login successful.",
            user: getPublicUser(user)
        });
    } catch (error) {
        console.error("Could not log in user:", error);
        return res.status(500).json({ error: "Could not log in. Please try again." });
    }
}

export { registerUser, signupUser, loginUser };