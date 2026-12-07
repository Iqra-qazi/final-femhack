const backendErrorKeys = {
  "Name, email, and password are required.": "registrationFieldsRequired",
  "Email and password are required.": "loginFieldsRequired",
  "Enter a valid email address.": "invalidEmail",
  "Password must be at least 8 characters.": "passwordTooShort",
  "Password must include at least one number.": "passwordNeedsNumber",
  "An account with this email already exists.": "emailTaken",
  "This username is already in use.": "usernameTaken",
  "Invalid admin invite code.": "invalidInviteCode",
  "Phone must be a string.": "phoneRequired",
  "Phone must use the Pakistani 03XX-XXXXXXX format.": "phoneFormat",
  "Role must be one of: Customer, Provider, Admin.": "invalidRole",
  "Invalid email or password.": "invalidCredentials",
  "Could not create your account. Please try again.": "registrationFailed",
  "Could not log in. Please try again.": "loginFailed",
  "Authentication is not configured.": "authUnavailable",
  "Database connection unavailable.": "serviceUnavailable",
  "Unauthorized": "unauthorized",
  "Invalid Token": "invalidToken",
  "Origin is not allowed by CORS.": "originRejected",
  "Route not found.": "routeNotFound",
  "Invalid request body.": "invalidRequest",
  "An unexpected server error occurred.": "unexpectedServerError"
};

export function getAuthErrorMessage(error, copy) {
  const response = error?.response;
  const responseData = response?.data;
  const rawContentType = response?.headers?.["content-type"]
    || response?.headers?.get?.("content-type")
    || "";
  const contentType = typeof rawContentType === "string" ? rawContentType.toLowerCase() : "";
  const hasContentType = contentType.length > 0;
  const isJsonResponse = hasContentType
    ? contentType.includes("json")
    : responseData !== null && typeof responseData === "object";

  if (response && !isJsonResponse) {
    return copy?.errors?.serverUnreachable
      || "Server unreachable or blocked. Check the API URL and server configuration.";
  }
  if (!response) {
    return copy?.errors?.serverUnreachable
      || "Server unreachable or blocked. Check the API URL and server configuration.";
  }

  const requestUrl = error?.config?.url?.split("?")[0] ?? "";
  const isLoginRequest = /\/(?:api\/)?auth\/login\/?$/i.test(requestUrl);
  if (response.status === 401 && isLoginRequest && isJsonResponse) {
    return copy?.errors?.invalidCredentials || "Invalid email or password";
  }

  const responseErrors = error?.response?.data?.errors ?? [];
  const fieldMessages = Array.isArray(responseErrors)
    ? responseErrors.map((item) => {
      const message = typeof item === "string" ? item : item?.message;
      if (typeof message !== "string" || (message?.length ?? 0) === 0) return "";
      const key = backendErrorKeys[message];
      return (key && copy?.errors?.[key]) || message;
    }).filter(Boolean)
    : [];
  if (fieldMessages.length > 0) {
    return [...new Set(fieldMessages)].join(" ");
  }

  const responseMessage = responseData?.error ?? responseData?.message;
  if (typeof responseMessage === "string" && (responseMessage?.length ?? 0) > 0) {
    const key = backendErrorKeys[responseMessage];
    return (key && copy?.errors?.[key]) || responseMessage;
  }

  return copy?.errors?.network
    ?? copy?.errors?.serverUnreachable
    ?? "Server unreachable or blocked. Check the API URL and server configuration.";
}
