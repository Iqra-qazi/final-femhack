const Booking = require("../models/Booking");
const Payment = require("../models/Payment");
const ProviderProfile = require("../models/ProviderProfile");
const Service = require("../models/Service");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const { ROLES } = require("../utils/roles");

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getPagination(query) {
  const page = Number(query.page || 1);
  const limit = Number(query.limit || 20);
  return { page, limit, skip: (page - 1) * limit };
}

async function overview(req, res) {
  const [
    bookings,
    customers,
    providers,
    pendingProviders,
    verifiedProviders,
    byStatus,
    categoryCounts,
    byArea,
    revenueResult,
    categoryNames
  ] = await Promise.all([
    Booking.countDocuments(),
    User.countDocuments({ role: ROLES.CUSTOMER }),
    ProviderProfile.countDocuments(),
    ProviderProfile.countDocuments({ verificationStatus: "pending" }),
    ProviderProfile.countDocuments({ verificationStatus: "verified" }),
    Booking.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $project: { _id: 0, status: "$_id", count: 1 } },
      { $sort: { status: 1 } }
    ]),
    Booking.aggregate([
      {
        $lookup: {
          from: Service.collection.name,
          localField: "service",
          foreignField: "_id",
          as: "service"
        }
      },
      { $unwind: "$service" },
      { $group: { _id: "$service.category", count: { $sum: 1 } } },
      { $project: { _id: 0, category: "$_id", count: 1 } },
      { $sort: { count: -1, category: 1 } }
    ]),
    Booking.aggregate([
      { $group: { _id: "$area", count: { $sum: 1 } } },
      { $project: { _id: 0, area: "$_id", count: 1 } },
      { $sort: { count: -1, area: 1 } }
    ]),
    Payment.aggregate([
      { $match: { status: "succeeded" } },
      { $group: { _id: null, total: { $sum: "$amount" } } }
    ]),
    Service.distinct("category")
  ]);
  const categoryCountMap = new Map(categoryCounts.map((entry) => [entry.category, entry.count]));
  const byCategory = categoryNames
    .map((category) => ({ category, count: categoryCountMap.get(category) || 0 }))
    .sort((left, right) => right.count - left.count || left.category.localeCompare(right.category));

  return res.status(200).json({
    success: true,
    overview: {
      totals: {
        bookings,
        customers,
        providers,
        pendingProviders,
        verifiedProviders,
        simulatedRevenue: revenueResult[0]?.total || 0
      },
      byStatus,
      byCategory,
      byArea
    }
  });
}

async function listBookings(req, res) {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};

  if (req.query.status) {
    filter.status = req.query.status;
  }
  if (req.query.area) {
    filter.area = req.query.area;
  }
  if (req.query.search) {
    filter.trackingNumber = {
      $regex: escapeRegExp(req.query.search),
      $options: "i"
    };
  }
  if (req.query.category) {
    const services = await Service.find({ category: req.query.category }).select("_id");
    if (services.length === 0) {
      return res.status(200).json({
        success: true,
        items: [],
        total: 0,
        page,
        pages: 0
      });
    }
    filter.service = { $in: services.map((service) => service._id) };
  }

  const [items, total] = await Promise.all([
    Booking.find(filter)
      .sort({ _id: -1 })
      .skip(skip)
      .limit(limit)
      .populate({ path: "service", select: "name category basePrice" })
      .populate({ path: "provider", select: "name" })
      .populate({ path: "customer", select: "name" }),
    Booking.countDocuments(filter)
  ]);

  return res.status(200).json({
    success: true,
    items,
    total,
    page,
    pages: Math.ceil(total / limit)
  });
}

async function getBooking(req, res) {
  const booking = await Booking.findById(req.params.id)
    .populate({ path: "customer", select: "name" })
    .populate({ path: "provider", select: "name" })
    .populate({ path: "service", select: "name category basePrice" });

  if (!booking) {
    throw new AppError(404, "Booking not found.");
  }

  return res.status(200).json({ success: true, booking });
}

module.exports = { overview, listBookings, getBooking };
