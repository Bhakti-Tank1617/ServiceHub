const mongoose = require("mongoose");
const Repair = require("../models/Repair");
const Customer = require("../models/Customer");
const User = require("../models/User");

const ALLOWED_STATUSES = [
  "Received",
  "Diagnosing",
  "In Progress",
  "Ready",
  "Delivered",
];

const COMPLETED_STATUSES = ["Ready", "Delivered"];

const getActor = async (reqUser) => {
  const user = await User.findById(reqUser.userId).select("_id name email role");
  if (user) {
    return {
      _id: user._id,
      name: user.name,
      role: user.role,
    };
  }
  return {
    _id: reqUser.userId,
    name: "Unknown User",
    role: reqUser.role || "",
  };
};

const isRepairOwnerOrAdmin = (repair, reqUser) => {
  if (!reqUser) return false;
  if (reqUser.role === "admin") return true;
  if (!repair.technicianId) return false;
  const assignedId = repair.technicianId._id
    ? String(repair.technicianId._id)
    : String(repair.technicianId);
  return assignedId === String(reqUser.userId);
};

const populateRepairQuery = (query) =>
  query
    .populate("customer", "_id name phone email")
    .populate("technicianId", "_id name email")
    .populate("activityHistory.performedBy", "_id name email role");

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const buildSearchClause = async (searchRaw) => {
  const search = typeof searchRaw === "string" ? searchRaw.trim() : "";
  if (!search) return null;

  const regex = new RegExp(escapeRegex(search), "i");
  const matchingCustomers = await Customer.find({
    $or: [{ name: regex }, { phone: regex }],
  }).select("_id");

  const clauses = [{ device: regex }, { issue: regex }];

  if (matchingCustomers.length > 0) {
    clauses.push({ customer: { $in: matchingCustomers.map((c) => c._id) } });
  }

  if (mongoose.isValidObjectId(search)) {
    clauses.push({ _id: new mongoose.Types.ObjectId(search) });
  }

  return { $or: clauses };
};

const computeStatsFromFilter = async (baseFilter) => {
  const rows = await Repair.aggregate([
    { $match: baseFilter },
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);

  const byStatus = {
    Received: 0,
    Diagnosing: 0,
    "In Progress": 0,
    Ready: 0,
    Delivered: 0,
  };

  let total = 0;
  for (const row of rows) {
    if (row._id in byStatus) {
      byStatus[row._id] = row.count;
    }
    total += row.count;
  }

  return {
    totalAssigned: total,
    pending: byStatus.Received + byStatus.Diagnosing,
    inProgress: byStatus["In Progress"],
    completed: byStatus.Ready + byStatus.Delivered,
    byStatus,
  };
};

// POST /api/customers/:customerId/repairs (admin only)
const createRepair = async (req, res) => {
  try {
    const { customerId } = req.params;
    const { device, issue } = req.body;

    if (!mongoose.isValidObjectId(customerId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID",
      });
    }

    const customer = await Customer.findById(customerId);
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    if (
      typeof device !== "string" ||
      !device.trim() ||
      typeof issue !== "string" ||
      !issue.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Device and issue are required",
      });
    }

    const actor = await getActor(req.user);

    const repair = await Repair.create({
      customer: customerId,
      device: device.trim(),
      issue: issue.trim(),
      activityHistory: [
        {
          action: "created",
          previousStatus: "",
          newStatus: "Received",
          notes: "Repair intake created.",
          performedBy: actor._id,
          performedByName: actor.name,
          performedByRole: actor.role,
          createdAt: new Date(),
        },
      ],
    });

    const populated = await populateRepairQuery(Repair.findById(repair._id));

    res.status(201).json({
      success: true,
      message: "Repair created successfully",
      data: populated,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to create repair",
    });
  }
};

// GET /api/repairs/my-repairs (authenticated user's assigned repairs strictly from JWT userId)
const getMyRepairs = async (req, res) => {
  try {
    const userObjectId = new mongoose.Types.ObjectId(req.user.userId);
    const { status, scope, search, sort = "newest", completedFrom, completedTo } = req.query;

    const baseFilter = { technicianId: userObjectId };
    const filter = { technicianId: userObjectId };

    if (status && status !== "All") {
      if (!ALLOWED_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message:
            "Invalid status. Use Received, Diagnosing, In Progress, Ready, or Delivered.",
        });
      }
      filter.status = status;
    } else if (scope === "completed") {
      filter.status = { $in: COMPLETED_STATUSES };
    } else if (scope === "active") {
      filter.status = { $nin: COMPLETED_STATUSES };
    }

    if (completedFrom || completedTo) {
      const range = {};
      if (completedFrom) {
        const fromDate = new Date(completedFrom);
        if (!Number.isNaN(fromDate.getTime())) {
          range.$gte = fromDate;
        }
      }
      if (completedTo) {
        const toDate = new Date(completedTo);
        if (!Number.isNaN(toDate.getTime())) {
          toDate.setHours(23, 59, 59, 999);
          range.$lte = toDate;
        }
      }
      if (Object.keys(range).length > 0) {
        filter.$and = [
          ...(filter.$and || []),
          {
            $or: [{ completedAt: range }, { completedAt: null, updatedAt: range }],
          },
        ];
      }
    }

    const searchClause = await buildSearchClause(search);
    if (searchClause) {
      filter.$and = [...(filter.$and || []), searchClause];
    }

    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 10);

    if (!Number.isInteger(page) || page < 1) {
      return res.status(400).json({
        success: false,
        message: "Page must be a positive integer",
      });
    }
    if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
      return res.status(400).json({
        success: false,
        message: "Limit must be between 1 and 50",
      });
    }

    const skip = (page - 1) * limit;
    const sortSpec = sort === "oldest" ? { createdAt: 1 } : { createdAt: -1 };

    const [repairs, total, stats] = await Promise.all([
      populateRepairQuery(
        Repair.find(filter).sort(sortSpec).skip(skip).limit(limit)
      ),
      Repair.countDocuments(filter),
      computeStatsFromFilter(baseFilter),
    ]);

    res.status(200).json({
      success: true,
      count: repairs.length,
      total,
      page,
      totalPages: Math.ceil(total / limit) || 1,
      stats,
      data: repairs,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch assigned repairs",
    });
  }
};

// GET /api/repairs (admin only global listing with optional technicianId filter)
const getAllRepairs = async (req, res) => {
  try {
    const { status, technicianId, search, sort = "newest" } = req.query;
    const filter = {};

    if (status && status !== "All") {
      if (!ALLOWED_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message:
            "Invalid status. Use Received, Diagnosing, In Progress, Ready, or Delivered.",
        });
      }
      filter.status = status;
    }

    if (technicianId && technicianId !== "All") {
      if (technicianId === "unassigned") {
        filter.technicianId = null;
        filter.$and = [
          ...(filter.$and || []),
          { $or: [{ technician: "" }, { technician: { $exists: false } }] },
        ];
      } else if (technicianId === "legacy") {
        filter.technicianId = null;
        filter.technician = { $exists: true, $ne: "" };
      } else if (mongoose.isValidObjectId(technicianId)) {
        filter.technicianId = new mongoose.Types.ObjectId(technicianId);
      } else {
        return res.status(400).json({
          success: false,
          message: "Invalid technicianId filter",
        });
      }
    }

    const searchClause = await buildSearchClause(search);
    if (searchClause) {
      filter.$and = [...(filter.$and || []), searchClause];
    }

    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 50);

    if (!Number.isInteger(page) || page < 1) {
      return res.status(400).json({
        success: false,
        message: "Page must be a positive integer",
      });
    }
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      return res.status(400).json({
        success: false,
        message: "Limit must be between 1 and 100",
      });
    }

    const skip = (page - 1) * limit;
    const sortSpec = sort === "oldest" ? { createdAt: 1 } : { createdAt: -1 };

    const [repairs, total] = await Promise.all([
      populateRepairQuery(
        Repair.find(filter).sort(sortSpec).skip(skip).limit(limit)
      ),
      Repair.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      count: repairs.length,
      total,
      page,
      totalPages: Math.ceil(total / limit) || 1,
      data: repairs,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch repairs",
    });
  }
};

// GET /api/customers/:customerId/repairs (scoped to logged-in technician's own repairs if not admin)
const getRepairsByCustomer = async (req, res) => {
  try {
    const { customerId } = req.params;

    if (!mongoose.isValidObjectId(customerId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID",
      });
    }

    const customer = await Customer.findById(customerId);
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    const { status } = req.query;
    if (status && !ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid status. Use Received, Diagnosing, In Progress, Ready, or Delivered.",
      });
    }

    const filter = { customer: customerId };

    // Technicians can ONLY see repairs assigned to their verified userId
    if (req.user.role !== "admin") {
      filter.technicianId = new mongoose.Types.ObjectId(req.user.userId);
    }

    if (status) {
      filter.status = status;
    }

    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 10);

    if (!Number.isInteger(page) || page < 1) {
      return res.status(400).json({
        success: false,
        message: "Page must be a positive integer",
      });
    }

    if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
      return res.status(400).json({
        success: false,
        message: "Limit must be between 1 and 50",
      });
    }

    const skip = (page - 1) * limit;

    const [repairs, total] = await Promise.all([
      populateRepairQuery(
        Repair.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit)
      ),
      Repair.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      count: repairs.length,
      total,
      page,
      totalPages: Math.ceil(total / limit) || 1,
      data: repairs,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch customer repairs",
    });
  }
};

// GET /api/repairs/:repairId (ownership enforced)
const getRepairById = async (req, res) => {
  try {
    const { repairId } = req.params;

    if (!mongoose.isValidObjectId(repairId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid repair ID",
      });
    }

    const repair = await populateRepairQuery(Repair.findById(repairId));
    if (!repair) {
      return res.status(404).json({
        success: false,
        message: "Repair not found",
      });
    }

    if (!isRepairOwnerOrAdmin(repair, req.user)) {
      return res.status(403).json({
        success: false,
        message: "Access denied: this repair is not assigned to you",
      });
    }

    res.status(200).json({
      success: true,
      data: repair,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch repair",
    });
  }
};

// PATCH /api/repairs/:repairId/status (ownership enforced + activity history logged)
const updateRepairStatus = async (req, res) => {
  try {
    const { repairId } = req.params;
    const { status, notes } = req.body;

    if (!mongoose.isValidObjectId(repairId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid repair ID",
      });
    }

    if (!ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid repair status",
      });
    }

    const repair = await Repair.findById(repairId);
    if (!repair) {
      return res.status(404).json({
        success: false,
        message: "Repair not found",
      });
    }

    if (!isRepairOwnerOrAdmin(repair, req.user)) {
      return res.status(403).json({
        success: false,
        message: "Access denied: you can only update repairs assigned to you",
      });
    }

    const previousStatus = repair.status;
    const noteText = typeof notes === "string" ? notes.trim() : "";

    repair.status = status;
    if (COMPLETED_STATUSES.includes(status)) {
      if (!repair.completedAt) {
        repair.completedAt = new Date();
      }
    } else {
      repair.completedAt = null;
    }

    if (previousStatus !== status || noteText) {
      const actor = await getActor(req.user);
      repair.activityHistory.push({
        action: previousStatus !== status ? "status_changed" : "note_updated",
        previousStatus,
        newStatus: status,
        notes: noteText,
        performedBy: actor._id,
        performedByName: actor.name,
        performedByRole: actor.role,
        createdAt: new Date(),
      });
    }

    await repair.save();
    const populated = await populateRepairQuery(Repair.findById(repair._id));

    res.status(200).json({
      success: true,
      message: "Repair status updated successfully",
      data: populated,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to update repair status",
    });
  }
};

// PATCH /api/repairs/:repairId/notes (ownership enforced, preserves existing notes & history)
const updateRepairNotes = async (req, res) => {
  try {
    const { repairId } = req.params;
    const {
      diagnosisNotes,
      workPerformed,
      partsReplaced,
      remarks,
      progressNote,
    } = req.body;

    if (!mongoose.isValidObjectId(repairId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid repair ID",
      });
    }

    const repair = await Repair.findById(repairId);
    if (!repair) {
      return res.status(404).json({
        success: false,
        message: "Repair not found",
      });
    }

    if (!isRepairOwnerOrAdmin(repair, req.user)) {
      return res.status(403).json({
        success: false,
        message: "Access denied: you can only update notes for repairs assigned to you",
      });
    }

    const changedLabels = [];

    if (typeof diagnosisNotes === "string" && diagnosisNotes.trim() !== repair.diagnosisNotes) {
      repair.diagnosisNotes = diagnosisNotes.trim();
      changedLabels.push("diagnosis notes");
    }
    if (typeof workPerformed === "string" && workPerformed.trim() !== repair.workPerformed) {
      repair.workPerformed = workPerformed.trim();
      changedLabels.push("work performed");
    }
    if (typeof partsReplaced === "string" && partsReplaced.trim() !== repair.partsReplaced) {
      repair.partsReplaced = partsReplaced.trim();
      changedLabels.push("parts replaced");
    }
    if (typeof remarks === "string" && remarks.trim() !== repair.remarks) {
      repair.remarks = remarks.trim();
      changedLabels.push("remarks");
    }

    const cleanProgressNote = typeof progressNote === "string" ? progressNote.trim() : "";

    if (changedLabels.length === 0 && !cleanProgressNote) {
      return res.status(400).json({
        success: false,
        message: "Provide a progress note or updated work record field",
      });
    }

    const actor = await getActor(req.user);
    const summaryNote = cleanProgressNote
      ? cleanProgressNote
      : `Updated ${changedLabels.join(", ")}.`;

    repair.activityHistory.push({
      action: "note_updated",
      previousStatus: repair.status,
      newStatus: repair.status,
      notes: summaryNote,
      performedBy: actor._id,
      performedByName: actor.name,
      performedByRole: actor.role,
      createdAt: new Date(),
    });

    await repair.save();
    const populated = await populateRepairQuery(Repair.findById(repair._id));

    res.status(200).json({
      success: true,
      message: "Repair notes saved successfully",
      data: populated,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to update repair notes",
    });
  }
};

// DELETE /api/repairs/:repairId (admin only)
const deleteRepair = async (req, res) => {
  try {
    const { repairId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(repairId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid repair ID",
      });
    }

    const repair = await Repair.findByIdAndDelete(repairId);
    if (!repair) {
      return res.status(404).json({
        success: false,
        message: "Repair not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Repair deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to delete repair",
    });
  }
};

// PATCH /api/repairs/:repairId/technician (admin only)
const assignTechnician = async (req, res) => {
  try {
    const { repairId } = req.params;
    const { technicianId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(repairId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid repair ID",
      });
    }

    if (
      typeof technicianId !== "string" ||
      !mongoose.Types.ObjectId.isValid(technicianId.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid technician user ID is required",
      });
    }

    const technicianUser = await User.findById(technicianId.trim()).select(
      "_id name email role"
    );

    if (!technicianUser) {
      return res.status(404).json({
        success: false,
        message: "Selected technician not found",
      });
    }

    if (technicianUser.role !== "technician") {
      return res.status(400).json({
        success: false,
        message: "Selected user must have the technician role",
      });
    }

    const repair = await Repair.findById(repairId);
    if (!repair) {
      return res.status(404).json({
        success: false,
        message: "Repair not found",
      });
    }

    const prevName = repair.technician ? repair.technician.trim() : "";
    const actor = await getActor(req.user);

    repair.technicianId = technicianUser._id;
    repair.technician = technicianUser.name;
    repair.assignedAt = new Date();
    repair.activityHistory.push({
      action: "technician_assigned",
      previousStatus: repair.status,
      newStatus: repair.status,
      notes:
        prevName && prevName !== technicianUser.name
          ? `Reassigned from ${prevName} to ${technicianUser.name}.`
          : `Assigned to ${technicianUser.name}.`,
      performedBy: actor._id,
      performedByName: actor.name,
      performedByRole: actor.role,
      createdAt: new Date(),
    });

    await repair.save();
    const populated = await populateRepairQuery(Repair.findById(repair._id));

    res.status(200).json({
      success: true,
      message: "Technician assigned successfully",
      data: populated,
      repair: populated,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to assign technician",
    });
  }
};

module.exports = {
  createRepair,
  getMyRepairs,
  getAllRepairs,
  getRepairsByCustomer,
  getRepairById,
  updateRepairStatus,
  updateRepairNotes,
  deleteRepair,
  assignTechnician,
};
