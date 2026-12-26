const authMiddleware = require("../middleware/authMiddleware");

const express = require("express");
const { createRepair,
     getRepairsByCustomer
 } = require("../controllers/repairController");

const router = express.Router();

router.post("/:customerId/repairs", authMiddleware,createRepair);
router.get("/:customerId/repairs",authMiddleware, getRepairsByCustomer);

module.exports = router;