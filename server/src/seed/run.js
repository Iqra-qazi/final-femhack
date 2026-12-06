const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Booking = require("../models/Booking");
const Counter = require("../models/Counter");
const User = require("../models/User");
const ProviderProfile = require("../models/ProviderProfile");
const Service = require("../models/Service");
const Payment = require("../models/Payment");
const { ROLES } = require("../utils/roles");
const { BOOKING_STATUSES } = require("../utils/bookingStatuses");

const DEV_PASSWORD = "SahulatDev@2026";
const SEED = 20261206;
const SEED_YEAR = 2026;
const BOOKING_COUNT = 300;
const BOOKING_COUNTER_KEY = `booking-${SEED_YEAR}`;
const SEED_COUNTER_KEY = `synthetic-bookings-${SEED_YEAR}`;
const AREAS = [
  "DHA",
  "Clifton",
  "PECHS",
  "Saddar",
  "Gulshan-e-Iqbal",
  "Gulistan-e-Johar",
  "North Nazimabad",
  "Nazimabad",
  "Korangi",
  "Lyari",
  "Malir",
  "FB Area"
];
const CATEGORIES = ["Home Services", "Health", "Bills & Top-ups", "Education"];
const PROVIDER_STATUSES = ["verified", "pending", "rejected"];

const seedDemoUsers = [
  { name: "Sahulat Admin", email: "admin@sahulat.local", phone: "0300-0000001", role: ROLES.ADMIN },
  { name: "Verified Provider", email: "verified.provider@sahulat.local", phone: "0300-0000002", role: ROLES.PROVIDER },
  { name: "Pending Provider", email: "pending.provider@sahulat.local", phone: "0300-0000003", role: ROLES.PROVIDER },
  { name: "Customer One", email: "customer1@sahulat.local", phone: "0300-0000004", role: ROLES.CUSTOMER, walletBalance: 5000, area: "DHA" },
  { name: "Customer Two", email: "customer2@sahulat.local", phone: "0300-0000005", role: ROLES.CUSTOMER, walletBalance: 5000, area: "Clifton" }
];

const seedServices = [
  { name: "AC Repair", category: "Home Services", minPrice: 2500, maxPrice: 6000 },
  { name: "Electrician", category: "Home Services", minPrice: 800, maxPrice: 3000 },
  { name: "Plumber", category: "Home Services", minPrice: 700, maxPrice: 2800 },
  { name: "Deep Cleaning", category: "Home Services", minPrice: 3000, maxPrice: 9000 },
  { name: "Carpenter", category: "Home Services", minPrice: 1000, maxPrice: 4000 },
  { name: "Pest Control", category: "Home Services", minPrice: 2500, maxPrice: 7000 },
  { name: "GP Consultation", category: "Health", minPrice: 1000, maxPrice: 2500 },
  { name: "Lab Test at Home", category: "Health", minPrice: 1500, maxPrice: 6000 },
  { name: "Physiotherapy Session", category: "Health", minPrice: 2000, maxPrice: 4500 },
  { name: "Dental Check-up", category: "Health", minPrice: 1500, maxPrice: 4000 },
  { name: "Electricity Bill", category: "Bills & Top-ups", minPrice: 2000, maxPrice: 25000 },
  { name: "Mobile Top-up", category: "Bills & Top-ups", minPrice: 100, maxPrice: 2000 },
  { name: "Internet Bill", category: "Bills & Top-ups", minPrice: 2500, maxPrice: 6000 },
  { name: "Gas Bill", category: "Bills & Top-ups", minPrice: 500, maxPrice: 6000 },
  { name: "Home Tutor (Math)", category: "Education", minPrice: 3000, maxPrice: 12000 },
  { name: "Quran Tutor", category: "Education", minPrice: 2500, maxPrice: 8000 },
  { name: "Coding Class", category: "Education", minPrice: 4000, maxPrice: 15000 }
].map((service) => ({
  name: service.name,
  category: service.category,
  basePrice: service.minPrice,
  maxPrice: service.maxPrice,
  active: true
}));

const LEGACY_DEMO_SERVICE_NAMES = [
  "Plumbing visit",
  "Electrical repair",
  "AC repair",
  "Doctor appointment",
  "Math tutoring"
];

const providerNames = [
  "Ayesha Khan", "Muhammad Ali", "Fatima Ahmed", "Hassan Raza", "Zainab Malik",
  "Bilal Hussain", "Hira Shah", "Usman Siddiqui", "Sana Iqbal", "Ahmed Farooq",
  "Maryam Tariq", "Hamza Sheikh", "Noor Javed", "Saad Qureshi", "Mahnoor Aslam",
  "Ali Haider", "Anum Khalid", "Fahad Mirza", "Iqra Yousaf", "Daniyal Butt",
  "Rabia Akhtar", "Umar Farooq", "Laiba Riaz", "Imran Saleem", "Saba Noor",
  "Zubair Abbas", "Mehwish Latif", "Taha Akram", "Adeel Chaudhry", "Komal Bashir"
];

const customerNames = [
  "Maham Iqbal", "Abdullah Khan", "Eman Shah", "Rayan Ahmed", "Areeba Malik",
  "Talha Raza", "Hafsa Noor", "Mustafa Ali", "Dua Siddiqui", "Ibrahim Qureshi",
  "Anaya Hussain", "Rehan Farooq", "Minsa Tariq", "Ammar Sheikh", "Aqsa Javed",
  "Shayan Aslam", "Nimra Haider", "Arham Khalid", "Haniya Mirza", "Zayan Yousaf",
  "Alina Butt", "Mikaal Akhtar", "Mishal Abbas", "Rizwan Saleem", "Sana Latif",
  "Ayan Chaudhry", "Rida Bashir", "Faris Ahmed", "Amina Riaz", "Danish Noor",
  "Saira Khan", "Yahya Malik", "Mehak Iqbal", "Ismail Shah", "Esha Raza",
  "Kashif Javed", "Nawal Siddiqui", "Haroon Hussain", "Sania Farooq", "Azlan Tariq"
];

function createSeededRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state += 0x6D2B79F5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function randomInt(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

function pick(random, items) {
  return items[Math.floor(random() * items.length)];
}

function weightedPick(random, items) {
  const totalWeight = items.reduce((total, item) => total + item.weight, 0);
  const target = random() * totalWeight;
  let runningWeight = 0;
  for (const item of items) {
    runningWeight += item.weight;
    if (target < runningWeight) return item.value;
  }
  return items[items.length - 1].value;
}

function emailFor(name, number) {
  const firstName = name.split(" ")[0].toLowerCase().replace(/[^a-z]/g, "");
  return `${firstName}.${number}@example.pk`;
}

function phoneFor(index, codeStart) {
  const operatorCode = String(codeStart + index).padStart(2, "0");
  const subscriberNumber = String(1000001 + index).padStart(7, "0");
  return `03${operatorCode}-${subscriberNumber}`;
}

function buildProviderSeeds(random) {
  const verifiedCategories = [
    ...Array(7).fill("Home Services"),
    ...Array(7).fill("Health"),
    ...Array(6).fill("Bills & Top-ups"),
    ...Array(6).fill("Education")
  ];
  const extraAssignments = [
    { category: "Home Services", verificationStatus: "pending" },
    { category: "Health", verificationStatus: "pending" },
    { category: "Bills & Top-ups", verificationStatus: "pending" },
    { category: "Education", verificationStatus: "rejected" }
  ];
  const assignments = [
    ...verifiedCategories.map((category) => ({ category, verificationStatus: "verified" })),
    ...extraAssignments
  ];

  return providerNames.map((name, index) => {
    const assignment = assignments[index];
    const area = pick(random, AREAS);
    return {
      user: {
        name,
        email: emailFor(name, 101 + index),
        phone: phoneFor(index, 10),
        role: ROLES.PROVIDER
      },
      profile: {
        category: assignment.category,
        area,
        bio: `${assignment.category} provider serving ${area}, Karachi.`,
        documents: [],
        verificationStatus: assignment.verificationStatus,
        rejectionReason: assignment.verificationStatus === "rejected"
          ? "Synthetic application requires clearer qualification documents."
          : ""
      }
    };
  });
}

function buildCustomerSeeds(random) {
  return customerNames.map((name, index) => ({
    name,
    email: emailFor(name, 201 + index),
    phone: phoneFor(index, 40),
    role: ROLES.CUSTOMER,
    walletBalance: 5000,
    area: pick(random, AREAS)
  }));
}

async function upsertProviderProfile(user, profile) {
  return ProviderProfile.findOneAndUpdate(
    { user: user._id },
    { $set: { user: user._id, ...profile } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
}

async function getDevPasswordHash() {
  const existingAdmin = await User.findOne({ email: "admin@sahulat.local" })
    .select("+passwordHash");
  if (
    typeof existingAdmin?.passwordHash === "string"
    && await bcrypt.compare(DEV_PASSWORD, existingAdmin.passwordHash)
  ) {
    return existingAdmin.passwordHash;
  }
  return bcrypt.hash(DEV_PASSWORD, 10);
}

async function upsertUser(seedUser, passwordHash) {
  const { walletBalance = 0, ...userData } = seedUser;
  return User.findOneAndUpdate(
    { email: userData.email },
    {
      $set: { ...userData, passwordHash },
      $setOnInsert: { walletBalance }
    },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
}

async function upsertServices() {
  for (const service of seedServices) {
    await Service.findOneAndUpdate(
      { name: service.name },
      { $set: service },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
  }

  for (const name of LEGACY_DEMO_SERVICE_NAMES) {
    const legacyService = await Service.findOne({ name });
    if (!legacyService) continue;

    if (await Booking.exists({ service: legacyService._id })) {
      await Service.updateOne({ _id: legacyService._id }, { $set: { active: false } });
    } else {
      await Service.deleteOne({ _id: legacyService._id });
    }
  }
}

async function reserveTrackingNumberStart() {
  const existingRange = await Counter.findOne({ key: SEED_COUNTER_KEY });
  if (existingRange) return existingRange.seq;

  await Counter.findOneAndUpdate(
    { key: BOOKING_COUNTER_KEY },
    { $setOnInsert: { seq: 0 } },
    { upsert: true, new: true, runValidators: true }
  );

  const existingTrackingNumbers = await Booking.find({
    trackingNumber: /^SH-2026-\d+$/
  }).select("trackingNumber").lean();
  const highestExistingSequence = existingTrackingNumbers.reduce((highest, booking) => {
    const sequence = Number(booking.trackingNumber.slice("SH-2026-".length));
    return Number.isInteger(sequence) ? Math.max(highest, sequence) : highest;
  }, 0);

  if (highestExistingSequence > 0) {
    await Counter.updateOne(
      { key: BOOKING_COUNTER_KEY },
      { $max: { seq: highestExistingSequence } },
      { runValidators: true }
    );
  }

  const reservedCounter = await Counter.findOneAndUpdate(
    { key: BOOKING_COUNTER_KEY },
    { $inc: { seq: BOOKING_COUNT } },
    { new: true, runValidators: true }
  );
  if (!reservedCounter) {
    throw new Error("Could not reserve the synthetic booking tracking-number range.");
  }

  const start = reservedCounter.seq - BOOKING_COUNT + 1;
  const seedRange = await Counter.findOneAndUpdate(
    { key: SEED_COUNTER_KEY },
    { $setOnInsert: { seq: start } },
    { upsert: true, new: true, runValidators: true }
  );
  if (!seedRange) {
    throw new Error("Could not save the synthetic booking tracking-number range.");
  }
  return seedRange.seq;
}

function buildMonthOptions() {
  const seasonalWeights = [2, 2, 3, 5, 7, 6, 4, 7, 5, 3, 5, 6];
  const months = [];
  for (let year = 2025; year <= 2026; year += 1) {
    const finalMonth = year === 2025 ? 11 : 10;
    for (let month = 0; month <= finalMonth; month += 1) {
      months.push({ year, month, weight: seasonalWeights[month] });
    }
  }
  return months;
}

function createScheduledAt(random, monthOptions) {
  const { year, month } = weightedPick(random, monthOptions.map((option) => ({
    value: option,
    weight: option.weight
  })));
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(
    year,
    month,
    randomInt(random, 1, daysInMonth),
    randomInt(random, 8, 19),
    randomInt(random, 0, 59)
  ));
}

function statusPath(status) {
  const paths = {
    Requested: ["Requested"],
    Accepted: ["Requested", "Accepted"],
    "On the way": ["Requested", "Accepted", "On the way"],
    "In Progress": ["Requested", "Accepted", "On the way", "In Progress"],
    Completed: ["Requested", "Accepted", "On the way", "In Progress", "Completed"],
    Cancelled: ["Requested", "Cancelled"]
  };
  return paths[status];
}

function buildStatusHistory(status, scheduledAt, customer, provider) {
  const path = statusPath(status);
  const interval = 60 * 60 * 1000;
  const minTime = Date.UTC(2025, 0, 1);
  const startTime = Math.max(minTime, scheduledAt.getTime() - (path.length - 1) * interval);

  return path.map((step, index) => {
    const isCustomerChange = index === 0 || step === "Cancelled";
    return {
      status: step,
      changedBy: isCustomerChange ? customer._id : provider._id,
      changedByRole: isCustomerChange ? ROLES.CUSTOMER : ROLES.PROVIDER,
      changedAt: new Date(startTime + index * interval),
      note: step === "Cancelled" ? "Synthetic cancellation." : ""
    };
  });
}

function buildBookingSeeds(random, trackingStart, services, customers, providersByCategory) {
  const statusWeights = [
    { value: "Completed", weight: 50 },
    { value: "Requested", weight: 12 },
    { value: "In Progress", weight: 12 },
    { value: "Cancelled", weight: 14 },
    { value: "Accepted", weight: 6 },
    { value: "On the way", weight: 6 }
  ];
  const monthOptions = buildMonthOptions();

  return Array.from({ length: BOOKING_COUNT }, (_, index) => {
    const service = pick(random, services);
    const providers = providersByCategory.get(service.category) || [];
    if (providers.length === 0) {
      throw new Error(`No verified provider is available for service category "${service.category}".`);
    }
    const provider = pick(random, providers);
    const customer = pick(random, customers);
    const scheduledAt = createScheduledAt(random, monthOptions);
    const status = weightedPick(random, statusWeights);
    const sequence = trackingStart + index;

    return {
      trackingNumber: `SH-${SEED_YEAR}-${String(sequence).padStart(4, "0")}`,
      customer: customer._id,
      provider: provider.user._id,
      service: service._id,
      area: provider.profile.area,
      address: `${randomInt(random, 1, 250)} ${pick(random, ["Street", "Road", "Lane"])}, ${provider.profile.area}, Karachi`,
      scheduledAt,
      notes: "Synthetic historical booking.",
      price: randomInt(random, service.basePrice, service.maxPrice),
      status,
      statusHistory: buildStatusHistory(status, scheduledAt, customer, provider.user),
      paymentStatus: "Unpaid"
    };
  });
}

function selectPaidBookings(random, bookings) {
  const completed = bookings.filter((booking) => booking.status === "Completed");
  const shuffled = [...completed];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const otherIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[otherIndex]] = [shuffled[otherIndex], shuffled[index]];
  }
  return new Set(shuffled.slice(0, Math.round(completed.length * 0.6)).map((booking) => booking.trackingNumber));
}

async function upsertBookings(bookingSeeds, paidTrackingNumbers) {
  const bookings = [];
  for (const bookingSeed of bookingSeeds) {
    const paymentStatus = paidTrackingNumbers.has(bookingSeed.trackingNumber) ? "Paid" : "Unpaid";
    const booking = await Booking.findOneAndUpdate(
      { trackingNumber: bookingSeed.trackingNumber },
      { $set: { ...bookingSeed, paymentStatus } },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    bookings.push({ booking, paid: paymentStatus === "Paid" });
  }
  return bookings;
}

async function upsertPayments(seededBookings) {
  const paymentKeys = [];
  for (const { booking, paid } of seededBookings) {
    if (!paid) continue;
    const idempotencyKey = `synthetic-seed-${booking.trackingNumber}`;
    const paidAt = booking.statusHistory[booking.statusHistory.length - 1].changedAt;
    await Payment.findOneAndUpdate(
      { customer: booking.customer, idempotencyKey },
      {
        $set: {
          booking: booking._id,
          customer: booking.customer,
          amount: booking.price,
          idempotencyKey,
          status: "succeeded",
          paidAt,
          createdAt: paidAt
        }
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    paymentKeys.push(idempotencyKey);
  }
  return paymentKeys;
}

async function reportCounts({ serviceNames, providerUsers, customerEmails, trackingNumbers, paymentKeys }) {
  const [services, providerProfiles, customers, bookingStatuses, payments] = await Promise.all([
    Service.countDocuments({ name: { $in: serviceNames }, active: true }),
    ProviderProfile.find({ user: { $in: providerUsers.map((user) => user._id) } })
      .select("verificationStatus")
      .lean(),
    User.countDocuments({ email: { $in: customerEmails } }),
    Booking.aggregate([
      { $match: { trackingNumber: { $in: trackingNumbers } } },
      { $group: { _id: "$status", count: { $sum: 1 } } }
    ]),
    Payment.countDocuments({ idempotencyKey: { $in: paymentKeys }, status: "succeeded" })
  ]);

  const providersByStatus = Object.fromEntries(PROVIDER_STATUSES.map((status) => [status, 0]));
  for (const profile of providerProfiles) {
    providersByStatus[profile.verificationStatus] += 1;
  }

  const bookingsByStatus = Object.fromEntries(BOOKING_STATUSES.map((status) => [status, 0]));
  for (const entry of bookingStatuses) {
    bookingsByStatus[entry._id] = entry.count;
  }

  console.log(JSON.stringify({
    services,
    providersByStatus,
    customers,
    bookingsByStatus,
    payments
  }, null, 2));
}

async function runSeed() {
  await connectDB();
  try {
    const random = createSeededRandom(SEED);
    const syntheticProviderSeeds = buildProviderSeeds(random);
    const syntheticCustomerSeeds = buildCustomerSeeds(random);
    const passwordHash = await getDevPasswordHash();
    const userSeeds = [
      ...seedDemoUsers,
      ...syntheticProviderSeeds.map((entry) => entry.user),
      ...syntheticCustomerSeeds
    ];
    const users = new Map();
    for (const seedUser of userSeeds) {
      const user = await upsertUser(seedUser, passwordHash);
      users.set(user.email, user);
    }

    const providerEntries = [];
    const demoProviderProfiles = [
      {
        email: "verified.provider@sahulat.local",
        profile: {
          category: "Home Services",
          area: "DHA",
          bio: "Experienced home service provider in Karachi.",
          documents: [],
          verificationStatus: "verified",
          rejectionReason: ""
        }
      },
      {
        email: "pending.provider@sahulat.local",
        profile: {
          category: "Health",
          area: "Clifton",
          bio: "Application awaiting review.",
          documents: [],
          verificationStatus: "pending",
          rejectionReason: ""
        }
      }
    ];
    for (const entry of demoProviderProfiles) {
      const user = users.get(entry.email);
      const profile = await upsertProviderProfile(user, entry.profile);
      providerEntries.push({ user, profile });
    }

    for (const entry of syntheticProviderSeeds) {
      const user = users.get(entry.user.email);
      const profile = await upsertProviderProfile(user, entry.profile);
      providerEntries.push({ user, profile });
    }

    await upsertServices();

    const services = await Service.find({
      name: { $in: seedServices.map((service) => service.name) },
      active: true
    });
    const providersByCategory = new Map(CATEGORIES.map((category) => [category, []]));
    for (const provider of providerEntries) {
      if (provider.profile.verificationStatus === "verified") {
        providersByCategory.get(provider.profile.category).push(provider);
      }
    }
    const customers = [
      users.get("customer1@sahulat.local"),
      users.get("customer2@sahulat.local"),
      ...syntheticCustomerSeeds.map((customer) => users.get(customer.email))
    ];
    const trackingStart = await reserveTrackingNumberStart();
    const bookingSeeds = buildBookingSeeds(random, trackingStart, services, customers, providersByCategory);
    const paidTrackingNumbers = selectPaidBookings(random, bookingSeeds);
    const seededBookings = await upsertBookings(bookingSeeds, paidTrackingNumbers);
    const paymentKeys = await upsertPayments(seededBookings);
    const providerUsers = providerEntries.map((entry) => entry.user);
    const customerEmails = customers.map((customer) => customer.email);
    const trackingNumbers = bookingSeeds.map((booking) => booking.trackingNumber);

    await reportCounts({
      serviceNames: seedServices.map((service) => service.name),
      providerUsers,
      customerEmails,
      trackingNumbers,
      paymentKeys
    });
  } finally {
    await mongoose.disconnect();
  }
}

runSeed().catch((error) => {
  const message = String(error.message || "Unknown error")
    .replace(/mongodb(?:\+srv)?:\/\/[^\s"'<>]+/gi, "[redacted MongoDB URI]");
  console.error(`Seed failed (${error.name || "Error"}): ${message}`);
  process.exitCode = 1;
});
