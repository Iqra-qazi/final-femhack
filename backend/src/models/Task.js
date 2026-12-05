import mongoose from "mongoose";

const taskSchema = new mongoose.Schema({
    input: { type: String, required: true },
    result: { type: String, required: true },
    imagePath: { type: String },
    createdAt: { type: Date, default: Date.now }
});

export default mongoose.model("Task", taskSchema);
