const Notification = require("../models/Notification");
const AppError = require("../utils/AppError");

function getPagination(query) {
  const page = Number(query.page || 1);
  const limit = Number(query.limit || 20);
  return { page, limit, skip: (page - 1) * limit };
}

async function listMine(req, res) {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { user: req.user._id };
  const [items, total] = await Promise.all([
    Notification.find(filter)
      .select("type message bookingId read createdAt")
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit),
    Notification.countDocuments(filter)
  ]);

  return res.status(200).json({
    success: true,
    items,
    total,
    page,
    pages: Math.ceil(total / limit)
  });
}

async function unreadCount(req, res) {
  const count = await Notification.countDocuments({ user: req.user._id, read: false });
  return res.status(200).json({ success: true, unreadCount: count });
}

async function markAllRead(req, res) {
  const result = await Notification.updateMany(
    { user: req.user._id, read: false },
    { $set: { read: true } }
  );
  return res.status(200).json({
    success: true,
    modifiedCount: result.modifiedCount
  });
}

async function markRead(req, res) {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { $set: { read: true } },
    { new: true, runValidators: true }
  ).select("type message bookingId read createdAt");

  if (!notification) {
    throw new AppError(404, "Notification not found.");
  }

  return res.status(200).json({ success: true, notification });
}

module.exports = { listMine, unreadCount, markAllRead, markRead };
