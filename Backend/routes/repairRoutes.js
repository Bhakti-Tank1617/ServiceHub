const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const {
  createRepair,
  getRepairsByCustomer,
} = require("../controllers/repairController");

const router = express.Router();

router.post("/:customerId/repairs", authMiddleware, authorizeRoles("admin"), createRepair);
router.get("/:customerId/repairs", authMiddleware, getRepairsByCustomer);

module.exports = router;
