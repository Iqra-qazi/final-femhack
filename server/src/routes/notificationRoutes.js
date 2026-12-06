const express = require("express");
const { param, query } = require("express-validator");
const notificationController = require("../controllers/notificationController");
const protect = require("../middleware/protect");
const { requireOwnership } = require("../middleware/ownership");
const asyncHandler = require("../utils/asyncHandler");
const validateRequest = require("../utils/validateRequest");
const Notification = require("../models/Notification");

const router = express.Router();

router.use(protect);

router.get(
  "/",
  [
    query("page").optional().isInt({ min: 1 }).withMessage("Page must be a positive integer."),
    query("limit").optional().isInt({ min: 1, max: 50 }).withMessage("Limit must be between 1 and 50.")
  ],
  validateRequest,
  asyncHandler(notificationController.listMine)
);

router.get("/unread-count", asyncHandler(notificationController.unreadCount));
router.patch("/read-all", asyncHandler(notificationController.markAllRead));
router.patch(
  "/:id/read",
  param("id").isMongoId().withMessage("Notification id must be a valid MongoDB id."),
  validateRequest,
  requireOwnership((req) => Notification.findById(req.params.id)),
  asyncHandler(notificationController.markRead)
);

module.exports = router;
