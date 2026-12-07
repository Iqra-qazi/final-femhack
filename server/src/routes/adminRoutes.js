const express = require("express");
const { body, param, query } = require("express-validator");
const adminProviderController = require("../controllers/adminProviderController");
const adminDashboardController = require("../controllers/adminDashboardController");
const authorize = require("../middleware/authorize");
const protect = require("../middleware/protect");
const asyncHandler = require("../utils/asyncHandler");
const { ROLES } = require("../utils/roles");
const { BOOKING_STATUSES } = require("../utils/bookingStatuses");
const validateRequest = require("../utils/validateRequest");

const router = express.Router();
const providerIdRule = () => param("id")
  .isMongoId().withMessage("Provider id must be a valid MongoDB id.");
const bookingIdRule = () => param("id")
  .isMongoId().withMessage("Booking id must be a valid MongoDB id.");

router.use(protect, authorize(ROLES.ADMIN));

router.get("/stats", asyncHandler(adminDashboardController.stats));
router.get("/overview", asyncHandler(adminDashboardController.overview));

router.get(
  "/bookings",
  [
    query("page").optional().isInt({ min: 1 }).withMessage("Page must be a positive integer."),
    query("limit").optional().isInt({ min: 1, max: 100 }).withMessage("Limit must be between 1 and 100."),
    query("status").optional().isIn(BOOKING_STATUSES).withMessage("Status is not valid."),
    query("category")
      .optional()
      .isString().withMessage("Category must be a string.")
      .bail()
      .trim()
      .isLength({ max: 100 }).withMessage("Category must be 100 characters or fewer."),
    query("area")
      .optional()
      .isString().withMessage("Area must be a string.")
      .bail()
      .trim()
      .isLength({ max: 100 }).withMessage("Area must be 100 characters or fewer."),
    query("search")
      .optional()
      .isString().withMessage("Search must be a string.")
      .bail()
      .trim()
      .isLength({ max: 100 }).withMessage("Search must be 100 characters or fewer."),
    query("from")
      .optional()
      .matches(/^\d{4}-\d{2}-\d{2}$/).withMessage("from must use YYYY-MM-DD format.")
      .bail()
      .isISO8601({ strict: true, strictSeparator: true }).withMessage("from must be a valid date."),
    query("to")
      .optional()
      .matches(/^\d{4}-\d{2}-\d{2}$/).withMessage("to must use YYYY-MM-DD format.")
      .bail()
      .isISO8601({ strict: true, strictSeparator: true }).withMessage("to must be a valid date.")
      .bail()
      .custom((value, { req }) => !req.query.from || value >= req.query.from)
      .withMessage("to must be on or after from.")
  ],
  validateRequest,
  asyncHandler(adminDashboardController.listBookings)
);

router.get(
  "/bookings/:id",
  bookingIdRule(),
  validateRequest,
  asyncHandler(adminDashboardController.getBooking)
);

router.get(
  "/providers",
  [
    query("status")
      .optional()
      .isString().withMessage("Status must be a string.")
      .bail()
      .isIn(["pending", "verified", "rejected"])
      .withMessage("Status must be pending, verified, or rejected.")
  ],
  validateRequest,
  asyncHandler(adminProviderController.listProviders)
);

router.get(
  "/providers/:id",
  providerIdRule(),
  validateRequest,
  asyncHandler(adminProviderController.getProvider)
);

router.patch(
  "/providers/:id/verify",
  providerIdRule(),
  validateRequest,
  asyncHandler(adminProviderController.verifyProvider)
);

router.patch(
  "/providers/:id/reject",
  [
    providerIdRule(),
    body("reason")
      .isString().withMessage("Rejection reason is required.")
      .bail()
      .trim()
      .isLength({ min: 5, max: 1000 })
      .withMessage("Rejection reason must be between 5 and 1000 characters.")
  ],
  validateRequest,
  asyncHandler(adminProviderController.rejectProvider)
);

module.exports = router;
