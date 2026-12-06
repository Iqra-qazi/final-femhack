const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");
const ProviderProfile = require("../models/ProviderProfile");
const { ROLES } = require("../utils/roles");

async function backfillProviderProfiles() {
  await connectDB();
  try {
    const providers = await User.find({ role: ROLES.PROVIDER })
      .select("name email")
      .sort({ email: 1 })
      .lean();
    const profiles = await ProviderProfile.find({
      user: { $in: providers.map((provider) => provider._id) }
    }).select("user").lean();
    const profiledUserIds = new Set(profiles.map((profile) => profile.user.toString()));
    const missingProviders = providers.filter(
      (provider) => !profiledUserIds.has(provider._id.toString())
    );
    let profilesCreated = 0;

    for (const provider of missingProviders) {
      try {
        const result = await ProviderProfile.updateOne(
          { user: provider._id },
          {
            $setOnInsert: {
              user: provider._id,
              verificationStatus: "pending"
            }
          },
          { upsert: true, runValidators: true, setDefaultsOnInsert: true }
        );
        profilesCreated += result.upsertedCount;
      } catch (error) {
        if (error.code === 11000 && await ProviderProfile.exists({ user: provider._id })) {
          continue;
        }
        throw error;
      }
    }

    console.log(JSON.stringify({
      providersMissingProfileBeforeBackfill: missingProviders.map(({ name, email }) => ({ name, email })),
      profilesCreated
    }, null, 2));
  } finally {
    await mongoose.disconnect();
  }
}

backfillProviderProfiles().catch((error) => {
  const message = String(error.message || "Unknown error")
    .replace(/mongodb(?:\+srv)?:\/\/[^\s"'<>]+/gi, "[redacted MongoDB URI]");
  console.error(`Provider profile backfill failed (${error.name || "Error"}): ${message}`);
  process.exitCode = 1;
});
