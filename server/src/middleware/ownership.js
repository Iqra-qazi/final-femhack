const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");

function isOwner(resource, user, ownerField = "user") {
  const owner = resource?.[ownerField];
  const ownerId = owner?._id ?? owner;
  const userId = user?._id ?? user;
  return ownerId != null && userId != null && ownerId.toString() === userId.toString();
}

function requireOwnership(loadResource, ownerField = "user") {
  if (typeof loadResource !== "function") {
    throw new TypeError("requireOwnership expects a resource loader function.");
  }

  return asyncHandler(async (req, res, next) => {
    const resource = await loadResource(req);
    if (!resource) {
      throw new AppError(404, "Resource not found.");
    }
    if (!isOwner(resource, req.user, ownerField)) {
      throw new AppError(403, "You do not own this resource.");
    }

    req.ownedResource = resource;
    return next();
  });
}

module.exports = { isOwner, requireOwnership };
