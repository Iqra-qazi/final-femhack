const ROLES = Object.freeze({
  CUSTOMER: "Customer",
  PROVIDER: "Provider",
  ADMIN: "Admin"
});

const ALLOWED_ROLES = Object.values(ROLES);

module.exports = { ROLES, ALLOWED_ROLES };
