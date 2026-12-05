import { API_URL } from "./config.js";

const baseUrl = API_URL.trim().replace(/\/+$/, "");

function getBaseUrl() {
  if (!baseUrl || baseUrl.includes("YOUR-BACKEND")) {
    throw new Error("Set the deployed backend URL in frontend/src/api/config.js.");
  }
  return baseUrl;
}

async function request(path, options) {
  let response;
  try {
    response = await fetch(`${getBaseUrl()}${path}`, options);
  } catch {
    throw new Error("The backend is not reachable. Check that it is running and try again.");
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error("The backend returned an unreadable response. Please try again.");
  }

  if (!response.ok) {
    const message = typeof payload?.error === "string" && payload.error.trim()
      ? payload.error
      : `The request failed with status ${response.status}. Please try again.`;
    throw new Error(message);
  }
  return payload;
}

export async function healthCheck() {
  const payload = await request("/health", { method: "GET" });
  if (payload?.status !== "ok") {
    throw new Error("The backend health check returned an unexpected response.");
  }
  return payload;
}

export async function runTask(input, imageFile) {
  const formData = new FormData();
  formData.append("input", input);
  if (imageFile) formData.append("image", imageFile);
  const payload = await request("/tasks/run", {
    method: "POST",
    body: formData
  });
  if (typeof payload?.result !== "string" || typeof payload?.id !== "string") {
    throw new Error("The backend returned an unexpected task result.");
  }
  return payload;
}

export async function getTasks() {
  const payload = await request("/tasks", { method: "GET" });
  if (!Array.isArray(payload?.tasks)) {
    throw new Error("The backend returned an unexpected task history.");
  }
  return payload.tasks;
}

export function getTaskImageUrl(imagePath) {
  return imagePath ? `${getBaseUrl()}${imagePath}` : "";
}
