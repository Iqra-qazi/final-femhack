const express = require("express");
const { body } = require("express-validator");
const walletController = require("../controllers/walletController");
const authorize = require("../middleware/authorize");
const protect = require("../middleware/protect");
const asyncHandler = require("../utils/asyncHandler");
const { ROLES } = require("../utils/roles");
const validateRequest = require("../utils/validateRequest");

const router = express.Router();

router.use(protect, authorize(ROLES.CUSTOMER));

router.get("/", asyncHandler(walletController.getWallet));
router.post(
  "/topup",
  body("amount")
    .isInt({ min: 1, max: 50000 })
    .withMessage("amount must be a positive integer no greater than 50000.")
    .toInt(),
  validateRequest,
  asyncHandler(walletController.topup)
);

module.exports = router;
