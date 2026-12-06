const AppError = require("../utils/AppError");

function authorize(...roles) {
  return function roleGuard(req, res, next) {
    if (!req.user) {
      return next(new AppError(401, "Authentication required."));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError(403, "You do not have permission to access this resource."));
    }
    return next();
  };
}

module.exports = authorize;
