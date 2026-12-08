const path = require("node:path");
const { isOwner } = require("../middleware/ownership");
const ProviderProfile = require("../models/ProviderProfile");
const AppError = require("../utils/AppError");
const { deleteUploadedFiles, uploadFileToCloudinary } = require("../middleware/upload");
const { emitAdminEvent } = require("../utils/emitter");

function toOwnProfile(profile) {
  return {
    id: profile._id.toString(),
    category: profile.category,
    area: profile.area,
    bio: profile.bio,
    documents: profile.documents.map((document) => ({
      url: document.url,
      name: document.name
    })),
    verificationStatus: profile.verificationStatus,
    rejectionReason: profile.rejectionReason
  };
}

async function apply(req, res) {
  const files = req.files || [];
  try {
    const existingProfile = await ProviderProfile.findOne({ user: req.user._id });
    if (existingProfile && !isOwner(existingProfile, req.user)) {
      throw new AppError(403, "You do not own this provider profile.");
    }
    if (existingProfile?.verificationStatus === "verified") {
      throw new AppError(409, "Verified providers cannot re-apply.");
    }

    const uploadedDocuments = [];
    for (const file of files) {
      const document = {
        url: `/uploads/${file.filename}`,
        name: path.basename(file.originalname),
        storageProvider: "local"
      };
      if (process.env.NODE_ENV === "production") {
        const uploaded = await uploadFileToCloudinary(file);
        document.url = uploaded.secure_url;
        document.publicId = uploaded.public_id;
        document.storageProvider = "cloudinary";
      }
      uploadedDocuments.push(document);
    }
    const documents = uploadedDocuments.length
      ? uploadedDocuments
      : existingProfile?.documents || [];

    const profile = await ProviderProfile.findOneAndUpdate(
      { user: req.user._id, verificationStatus: { $ne: "verified" } },
      {
        $set: {
          user: req.user._id,
          category: req.body.category,
          area: req.body.area,
          bio: req.body.bio || "",
          documents,
          verificationStatus: "pending",
          rejectionReason: ""
        }
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );

    if (!profile) {
      throw new AppError(409, "Provider profile changed; please try again.");
    }

    emitAdminEvent("provider_application");
    return res.status(200).json({
      success: true,
      profile: toOwnProfile(profile)
    });
  } catch (error) {
    await deleteUploadedFiles(files);
    if (error.code === 11000) {
      const currentProfile = await ProviderProfile.findOne({ user: req.user._id });
      if (currentProfile?.verificationStatus === "verified") {
        throw new AppError(409, "Verified providers cannot re-apply.");
      }
    }
    throw error;
  }
}

async function getMe(req, res) {
  const profile = await ProviderProfile.findOne({ user: req.user._id });
  if (!profile) {
    throw new AppError(404, "Provider profile not found.");
  }
  if (!isOwner(profile, req.user)) {
    throw new AppError(403, "You do not own this provider profile.");
  }

  return res.status(200).json({
    success: true,
    profile: toOwnProfile(profile)
  });
}

async function listVerified(req, res) {
  const filter = { verificationStatus: "verified" };
  const category = typeof req.query.category === "string" ? req.query.category.trim() : "";
  const area = typeof req.query.area === "string" ? req.query.area.trim() : "";
  if (category) filter.category = category;
  if (area) filter.area = area;

  const profiles = await ProviderProfile.find(filter)
    .select("user category area")
    .populate({ path: "user", select: "name" })
    .sort({ _id: -1 });

  const providers = profiles
    .filter((profile) => profile.user)
    .map((profile) => ({
      id: profile.user._id.toString(),
      name: profile.user.name,
      category: profile.category,
      area: profile.area,
      verified: true
    }));

  return res.status(200).json({ success: true, providers });
}

module.exports = { apply, getMe, listVerified };
