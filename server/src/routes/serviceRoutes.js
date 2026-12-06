const express = require("express");
const { query } = require("express-validator");
const serviceController = require("../controllers/serviceController");
const protect = require("../middleware/protect");
const asyncHandler = require("../utils/asyncHandler");
const validateRequest = require("../utils/validateRequest");

const router = express.Router();

router.use(protect);
router.get(
  "/",
  [
    query("category")
      .optional()
      .isString().withMessage("Category filter must be a string.")
      .bail()
      .trim()
      .isLength({ max: 100 }).withMessage("Category filter is too long.")
  ],
  validateRequest,
  asyncHandler(serviceController.listActive)
);

module.exports = router;
