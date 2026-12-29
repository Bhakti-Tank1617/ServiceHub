const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const {
  getMyRepairs,
  getAllRepairs,
  getRepairById,
  updateRepairStatus,
  updateRepairNotes,
  deleteRepair,
  assignTechnician,
} = require("../controllers/repairController");

const router = express.Router();

// Static routes MUST be declared before dynamic /:repairId routes
router.get("/my-repairs", authMiddleware, authorizeRoles("technician", "admin"), getMyRepairs);
router.get("/", authMiddleware, authorizeRoles("admin"), getAllRepairs);

// Dynamic repair routes (ownership enforced inside controllers)
router.get("/:repairId", authMiddleware, getRepairById);
router.patch("/:repairId/status", authMiddleware, updateRepairStatus);
router.patch("/:repairId/notes", authMiddleware, updateRepairNotes);
router.patch("/:repairId/technician", authMiddleware, authorizeRoles("admin"), assignTechnician);
router.delete("/:repairId", authMiddleware, authorizeRoles("admin"), deleteRepair);

module.exports = router;
