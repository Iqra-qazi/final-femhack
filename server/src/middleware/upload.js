const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const multer = require("multer");
const { v2: cloudinary } = require("cloudinary");
const AppError = require("../utils/AppError");

const uploadDirectory = path.resolve(__dirname, "../../uploads");
const isProduction = process.env.NODE_ENV === "production";
const maxFileSize = isProduction ? 1024 * 1024 : 5 * 1024 * 1024;
const maxFiles = 3;
const cloudinaryOptions = {
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
};
const cloudinaryConfigured = Object.values(cloudinaryOptions).every(
  (value) => typeof value === "string" && value.trim().length > 0
);
const extensionsByMimeType = {
  "application/pdf": [".pdf"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"]
};

if (!isProduction) {
  fs.mkdirSync(uploadDirectory, { recursive: true });
}

const diskStorage = multer.diskStorage({
  destination(req, file, callback) {
    callback(null, uploadDirectory);
  },
  filename(req, file, callback) {
    const extension = path.extname(file.originalname).toLowerCase();
    callback(null, `${crypto.randomBytes(16).toString("hex")}${extension}`);
  }
});

const storage = isProduction ? multer.memoryStorage() : diskStorage;
if (cloudinaryConfigured) {
  cloudinary.config(cloudinaryOptions);
}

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

function uploadFileToCloudinary(file) {
  if (!isProduction || !cloudinaryConfigured) {
    throw new AppError(
      503,
      "Provider document upload is not available in production until Cloudinary is configured."
    );
  }

  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload_stream(
      { folder: "sahulat/provider-documents", resource_type: "auto" },
      (error, result) => {
        if (error) {
          reject(new AppError(502, "Cloudinary document upload failed."));
          return;
        }
        if (!result?.secure_url || !result.public_id) {
          reject(new Error("Cloudinary did not return a document URL."));
          return;
        }
        file.cloudinaryPublicId = result.public_id;
        file.cloudinaryResourceType = result.resource_type;
        resolve(result);
      }
    ).end(file.buffer);
  });
}

async function deleteUploadedFiles(files = []) {
  await Promise.all(files.map(async (file) => {
    if (file.cloudinaryPublicId) {
      try {
        await cloudinary.uploader.destroy(file.cloudinaryPublicId, {
          resource_type: file.cloudinaryResourceType || "raw"
        });
      } catch {
        throw new AppError(502, "Cloudinary document cleanup failed.");
      }
      return;
    }

    if (!file.path) {
      return;
    }
    if (path.dirname(path.resolve(file.path)) !== uploadDirectory) {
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

module.exports = {
  uploadDocuments,
  uploadDirectory,
  deleteUploadedFiles,
  uploadFileToCloudinary
};
