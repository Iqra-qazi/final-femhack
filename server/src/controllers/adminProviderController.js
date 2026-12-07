const ProviderProfile = require("../models/ProviderProfile");
const AppError = require("../utils/AppError");
const createNotification = require("../utils/notify");
const { emitNotification, emitAdminEvent } = require("../utils/emitter");

async function listProviders(req, res) {
  const filter = req.query.status ? { verificationStatus: req.query.status } : {};
  const providers = await ProviderProfile.find(filter)
    .select("user category area bio verificationStatus rejectionReason")
    .populate({ path: "user", select: "name email phone" })
    .sort({ _id: -1 });

  return res.status(200).json({ success: true, providers });
}

async function getProvider(req, res) {
  const provider = await ProviderProfile.findById(req.params.id)
    .populate({ path: "user", select: "name email phone role" });
  if (!provider) {
    throw new AppError(404, "Provider profile not found.");
  }

  return res.status(200).json({ success: true, provider });
}

async function updatePendingProvider(id, updates) {
  const provider = await ProviderProfile.findOneAndUpdate(
    { _id: id, verificationStatus: "pending" },
    { $set: updates },
    { new: true, runValidators: true }
  );
  if (provider) {
    return provider;
  }

  const existingProvider = await ProviderProfile.findById(id);
  if (!existingProvider) {
    throw new AppError(404, "Provider profile not found.");
  }
  throw new AppError(409, "Only pending provider applications can be reviewed.");
}

async function verifyProvider(req, res) {
  const provider = await updatePendingProvider(req.params.id, {
    verificationStatus: "verified",
    rejectionReason: ""
  });

  const notification = await createNotification(
    provider.user,
    "provider_verified",
    "Your provider application has been verified."
  );
  emitNotification(notification);
  emitAdminEvent("provider_verified");

  return res.status(200).json({ success: true, provider });
}

async function rejectProvider(req, res) {
  const provider = await updatePendingProvider(req.params.id, {
    verificationStatus: "rejected",
    rejectionReason: req.body.reason.trim()
  });

  const notification = await createNotification(
    provider.user,
    "provider_rejected",
    `Your provider application was rejected: ${provider.rejectionReason}`
  );
  emitNotification(notification);
  emitAdminEvent("provider_rejected");

  return res.status(200).json({ success: true, provider });
}

module.exports = { listProviders, getProvider, verifyProvider, rejectProvider };
