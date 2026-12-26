const authMiddleware = require("../middleware/authMiddleware")
const authorizeRoles = require("../middleware/roleMiddleware")

const express = require("express");
const { getRepairById,
    updateRepairStatus,
    deleteRepair,
    assignTechnician
 } = require("../controllers/repairController");

const router = express.Router();

router.get("/:repairId", authMiddleware,getRepairById);
router.patch("/:repairId/status",authMiddleware, updateRepairStatus);
router.delete("/:repairId", authMiddleware,deleteRepair)
router.patch("/:repairId/technician",authMiddleware, authorizeRoles("admin"),assignTechnician);

module.exports = router;