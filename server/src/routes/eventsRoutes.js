const express = require("express");
const { query } = require("express-validator");
const eventsController = require("../controllers/eventsController");
const protect = require("../middleware/protect");
const asyncHandler = require("../utils/asyncHandler");
const validateRequest = require("../utils/validateRequest");

const router = express.Router();

router.get(
  "/",
  protect,
  query("since")
    .isISO8601({ strict: true, strictSeparator: true })
    .withMessage("since must be a valid ISO timestamp."),
  validateRequest,
  asyncHandler(eventsController.getEvents)
);

module.exports = router;
