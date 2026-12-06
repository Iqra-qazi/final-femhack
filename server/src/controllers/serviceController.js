const Service = require("../models/Service");

async function listActive(req, res) {
  const filter = { active: true };
  const category = typeof req.query.category === "string" ? req.query.category.trim() : "";
  if (category) {
    filter.category = category;
  }

  const services = await Service.find(filter)
    .select("name category basePrice active")
    .sort({ category: 1, name: 1 });

  return res.status(200).json({ success: true, services });
}

module.exports = { listActive };
