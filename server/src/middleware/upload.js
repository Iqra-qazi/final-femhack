const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const multer = require("multer");
const AppError = require("../utils/AppError");

const uploadDirectory = path.resolve(__dirname, "../../uploads");
const maxFileSize = 5 * 1024 * 1024;
const maxFiles = 3;
const extensionsByMimeType = {
  "application/pdf": [".pdf"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"]
};

fs.mkdirSync(uploadDirectory, { recursive: true });

const storage = multer.diskStorage({
  destination(req, file, callback) {
    callback(null, uploadDirectory);
  },
  filename(req, file, callback) {
    const extension = path.extname(file.originalname).toLowerCase();
    callback(null, `${crypto.randomBytes(16).toString("hex")}${extension}`);
  }
});

function fileFilter(req, file, callback) {
  const allowedExtensions = extensionsByMimeType[file.mimetype];
  const extension = path.extname(file.originalname).toLowerCase();

  if (!allowedExtensions || !allowedExtensions.includes(extension)) {
    return callback(new AppError(
      400,
      "Only PDF, JPG/JPEG, and PNG documents with matching file extensions are allowed."
    ));
  }
  return callback(null, true);
}

const uploadDocuments = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: maxFileSize,
    files: maxFiles,
    fields: 3,
    fieldSize: 1024,
    parts: maxFiles + 3
  }
}).array("documents", maxFiles);

async function deleteUploadedFiles(files = []) {
  await Promise.all(files.map(async (file) => {
    if (!file.path || path.dirname(path.resolve(file.path)) !== uploadDirectory) {
      throw new Error("Refusing to remove a file outside the uploads directory.");
    }

    try {
      await fs.promises.unlink(file.path);
    } catch (error) {
      if (error.code !== "ENOENT") {
        throw error;
      }
    }
  }));
}

module.exports = { uploadDocuments, uploadDirectory, deleteUploadedFiles };
