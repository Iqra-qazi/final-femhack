const multer = require("multer");

const multerErrorMessages = {
  LIMIT_FILE_SIZE: "Each document must be 5 MB or smaller.",
  LIMIT_FILE_COUNT: "You may upload no more than 3 documents.",
  LIMIT_UNEXPECTED_FILE: "Use the documents field and upload no more than 3 files.",
  LIMIT_FIELD_COUNT: "Only category, area, and bio fields are allowed.",
  LIMIT_FIELD_VALUE: "A text field exceeds the allowed size.",
  LIMIT_PART_COUNT: "The upload contains too many fields or files."
};

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  let statusCode = Number.isInteger(error.statusCode) ? error.statusCode : 500;
  let message = error.isOperational ? error.message : "Internal server error.";
  let errors = Array.isArray(error.errors) ? error.errors : undefined;

  if (error instanceof multer.MulterError) {
    statusCode = 400;
    message = multerErrorMessages[error.code] || "Invalid multipart upload.";
  } else if (error.name === "ValidationError") {
    statusCode = 400;
    message = "Validation failed.";
    errors = Object.values(error.errors).map((item) => ({
      field: item.path,
      message: item.message
    }));
  } else if (error.name === "CastError") {
    statusCode = 400;
    message = "Invalid value.";
  } else if (error.code === 11000) {
    statusCode = 409;
    message = "A record with that value already exists.";
  } else if (statusCode >= 500) {
    console.error("Unhandled API error:", error);
  }

  const payload = { success: false, message };
  if (errors?.length) {
    payload.errors = errors;
  }
  return res.status(statusCode).json(payload);
}

module.exports = errorHandler;
