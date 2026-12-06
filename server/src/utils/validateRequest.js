const { validationResult } = require("express-validator");
const AppError = require("./AppError");

function validateRequest(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const errors = result.array().map(({ location, path, msg }) => ({
    location,
    field: path,
    message: msg
  }));
  const message = [...new Set(errors.map((error) => error.message))].join(" ");
  return next(new AppError(400, message || "Validation failed.", errors));
}

module.exports = validateRequest;
