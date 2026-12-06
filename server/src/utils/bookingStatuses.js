const BOOKING_STATUSES = Object.freeze([
  "Requested",
  "Accepted",
  "On the way",
  "In Progress",
  "Completed",
  "Cancelled"
]);

const NEXT_BOOKING_STATUS = Object.freeze({
  Requested: "Accepted",
  Accepted: "On the way",
  "On the way": "In Progress",
  "In Progress": "Completed"
});

module.exports = { BOOKING_STATUSES, NEXT_BOOKING_STATUS };
