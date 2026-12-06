const express = require("express");
const { body } = require("express-validator");
const authController = require("../controllers/authController");
const protect = require("../middleware/protect");
const authorize = require("../middleware/authorize");
const asyncHandler = require("../utils/asyncHandler");
const validateRequest = require("../utils/validateRequest");
const { ALLOWED_ROLES, ROLES } = require("../utils/roles");

const router = express.Router();
const emailRule = () => body("email")
  .isString().withMessage("Email must be a string.")
  .bail()
  .trim()
  .isEmail().withMessage("Enter a valid email address.")
  .bail()
  .normalizeEmail();
const passwordRule = () => body("password")
  .isString().withMessage("Password must be a string.")
  .bail()
  .isLength({ min: 8 }).withMessage("Password must be at least 8 characters.")
  .matches(/\d/).withMessage("Password must include at least one number.");

router.post(
  "/register",
  [
    body("name")
      .isString().withMessage("Name must be a string.")
      .bail()
      .trim()
      .notEmpty().withMessage("Name is required.")
      .isLength({ max: 100 }).withMessage("Name must be 100 characters or fewer."),
    emailRule(),
    body("phone")
      .isString().withMessage("Phone must be a string.")
      .bail()
      .trim()
      .matches(/^03\d{2}-\d{7}$/).withMessage("Phone must use the Pakistani 03XX-XXXXXXX format."),
    passwordRule(),
    body("role")
      .isString().withMessage("Role must be a string.")
      .bail()
      .isIn(ALLOWED_ROLES).withMessage(`Role must be one of: ${ALLOWED_ROLES.join(", ")}.`),
    body("inviteCode")
      .optional()
      .isString().withMessage("Invite code must be a string.")
      .bail()
      .trim()
      .isLength({ max: 128 }).withMessage("Invite code is too long.")
  ],
  validateRequest,
  asyncHandler(authController.register)
);

router.post(
  "/login",
  [emailRule(), passwordRule()],
  validateRequest,
  asyncHandler(authController.login)
);

router.get("/me", protect, asyncHandler(authController.me));
router.get(
  "/admin-check",
  protect,
  authorize(ROLES.ADMIN),
  authController.adminCheck
);

module.exports = router;
