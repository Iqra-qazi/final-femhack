const express = require("express");
const { body, query } = require("express-validator");
const providerController = require("../controllers/providerController");
const authorize = require("../middleware/authorize");
const protect = require("../middleware/protect");
const { deleteUploadedFiles, uploadDocuments } = require("../middleware/upload");
const asyncHandler = require("../utils/asyncHandler");
const { ROLES } = require("../utils/roles");
const validateRequest = require("../utils/validateRequest");

const router = express.Router();

function validateApplication(req, res, next) {
  validateRequest(req, res, (error) => {
    if (!error) {
      return next();
    }
    return deleteUploadedFiles(req.files)
      .then(() => next(error))
      .catch(next);
  });
}

router.post(
  "/apply",
  protect,
  authorize(ROLES.PROVIDER),
  uploadDocuments,
  [
    body("category")
      .isString().withMessage("Category must be a string.")
      .bail()
      .trim()
      .notEmpty().withMessage("Category is required.")
      .isLength({ max: 100 }).withMessage("Category must be 100 characters or fewer."),
    body("area")
      .isString().withMessage("Area must be a string.")
      .bail()
      .trim()
      .notEmpty().withMessage("Area is required.")
      .isLength({ max: 100 }).withMessage("Area must be 100 characters or fewer."),
    body("bio")
      .optional()
      .isString().withMessage("Bio must be a string.")
      .bail()
      .trim()
      .isLength({ max: 500 }).withMessage("Bio must be 500 characters or fewer.")
  ],
  validateApplication,
  asyncHandler(providerController.apply)
);

router.get(
  "/me",
  protect,
  authorize(ROLES.PROVIDER),
  asyncHandler(providerController.getMe)
);

router.get(
  "/",
  protect,
  [
    query("category")
      .optional()
      .isString().withMessage("Category filter must be a string.")
      .bail()
      .trim()
      .isLength({ max: 100 }).withMessage("Category filter is too long."),
    query("area")
      .optional()
      .isString().withMessage("Area filter must be a string.")
      .bail()
      .trim()
      .isLength({ max: 100 }).withMessage("Area filter is too long.")
  ],
  validateRequest,
  asyncHandler(providerController.listVerified)
);

module.exports = router;
