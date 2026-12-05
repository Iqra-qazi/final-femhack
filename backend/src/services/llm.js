import Anthropic from "@anthropic-ai/sdk";
import { config } from "../config/env.js";

const client = config.anthropicApiKey
    ? new Anthropic({
        apiKey: config.anthropicApiKey,
        timeout: 30_000
    })
    : null;

async function runTask(prompt, system, image) {
    if (!client) {
        const error = new Error("Task processing is unavailable because ANTHROPIC_API_KEY is not configured.");
        error.status = 503;
        throw error;
    }

    const content = [];
    if (image) {
        content.push({
            type: "image",
            source: {
                type: "base64",
                media_type: image.mediaType,
                data: image.data
            }
        });
    }
    content.push({ type: "text", text: prompt });

    const response = await client.messages.create({
        model: config.modelName,
        max_tokens: config.maxTokens,
        system,
        messages: [{ role: "user", content }]
    });

    return response.content
        .filter((block) => block.type === "text")
        .map((block) => block.text)
        .join("");
}

export { runTask };
