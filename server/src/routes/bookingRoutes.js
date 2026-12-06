const express = require("express");
const { body, param, query } = require("express-validator");
const bookingController = require("../controllers/bookingController");
const paymentController = require("../controllers/paymentController");
const authorize = require("../middleware/authorize");
const protect = require("../middleware/protect");
const asyncHandler = require("../utils/asyncHandler");
const { BOOKING_STATUSES } = require("../utils/bookingStatuses");
const { ROLES } = require("../utils/roles");
const validateRequest = require("../utils/validateRequest");

const router = express.Router();
const bookingIdRule = () => param("id")
  .isMongoId().withMessage("Booking id must be a valid MongoDB id.");
const paginationRules = [
  query("page").optional().isInt({ min: 1 }).withMessage("Page must be a positive integer."),
  query("limit").optional().isInt({ min: 1, max: 50 }).withMessage("Limit must be between 1 and 50.")
];
const noteRule = () => body("note")
  .optional()
  .isString().withMessage("Note must be a string.")
  .bail()
  .trim()
  .isLength({ max: 500 }).withMessage("Note must be 500 characters or fewer.");

router.use(protect);

router.post(
  "/",
  authorize(ROLES.CUSTOMER),
  [
    body("serviceId").isMongoId().withMessage("serviceId must be a valid MongoDB id."),
    body("providerId").isMongoId().withMessage("providerId must be a valid MongoDB id."),
    body("area")
      .isString().withMessage("Area must be a string.")
      .bail()
      .trim()
      .notEmpty().withMessage("Area is required.")
      .isLength({ max: 100 }).withMessage("Area must be 100 characters or fewer."),
    body("address")
      .isString().withMessage("Address must be a string.")
      .bail()
      .trim()
      .notEmpty().withMessage("Address is required.")
      .isLength({ max: 1000 }).withMessage("Address must be 1000 characters or fewer."),
    body("scheduledAt")
      .isISO8601({ strict: true, strictSeparator: true })
      .withMessage("scheduledAt must be a valid ISO date.")
      .bail()
      .custom((value) => new Date(value).getTime() > Date.now())
      .withMessage("scheduledAt must be in the future."),
    body("notes")
      .optional()
      .isString().withMessage("Notes must be a string.")
      .bail()
      .trim()
      .isLength({ max: 1000 }).withMessage("Notes must be 1000 characters or fewer.")
  ],
  validateRequest,
  asyncHandler(bookingController.create)
);

router.get(
  "/mine",
  authorize(ROLES.CUSTOMER, ROLES.PROVIDER),
  [
    ...paginationRules,
    query("status")
      .optional()
      .isIn(BOOKING_STATUSES).withMessage("Status is not valid."),
    query("search")
      .optional()
      .isString().withMessage("Search must be a string.")
      .bail()
      .trim()
      .isLength({ max: 100 }).withMessage("Search must be 100 characters or fewer.")
  ],
  validateRequest,
  asyncHandler(bookingController.listMine)
);

router.get(
  "/:id/receipt",
  bookingIdRule(),
  validateRequest,
  asyncHandler(paymentController.getReceipt)
);

router.get(
  "/:id",
  bookingIdRule(),
  validateRequest,
  asyncHandler(bookingController.getById)
);

router.patch(
  "/:id/status",
  authorize(ROLES.PROVIDER),
  [
    bookingIdRule(),
    body("status")
      .isString().withMessage("Status must be a string.")
      .bail()
      .isIn(["Accepted", "On the way", "In Progress", "Completed"])
      .withMessage("Status is not a valid next booking status."),
    noteRule()
  ],
  validateRequest,
  asyncHandler(bookingController.updateStatus)
);

router.patch(
  "/:id/cancel",
  authorize(ROLES.CUSTOMER),
  [bookingIdRule(), noteRule()],
  validateRequest,
  asyncHandler(bookingController.cancel)
);

module.exports = router;
