const express = require("express");
const { header, param } = require("express-validator");
const paymentController = require("../controllers/paymentController");
const authorize = require("../middleware/authorize");
const protect = require("../middleware/protect");
const asyncHandler = require("../utils/asyncHandler");
const { ROLES } = require("../utils/roles");
const validateRequest = require("../utils/validateRequest");

const router = express.Router();

router.use(protect, authorize(ROLES.CUSTOMER));
router.post(
  "/booking/:bookingId",
  [
    param("bookingId").isMongoId().withMessage("Booking id must be a valid MongoDB id."),
    header("Idempotency-Key")
      .isString().withMessage("Idempotency-Key header is required.")
      .bail()
      .trim()
      .notEmpty().withMessage("Idempotency-Key header is required.")
      .isLength({ max: 200 }).withMessage("Idempotency-Key must be 200 characters or fewer.")
  ],
  validateRequest,
  asyncHandler(paymentController.payBooking)
);

module.exports = router;
