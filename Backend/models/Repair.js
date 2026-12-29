const mongoose = require("mongoose");

const activityItemSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      enum: ["created", "status_changed", "note_updated", "technician_assigned"],
      required: true,
    },
    previousStatus: {
      type: String,
      trim: true,
      default: "",
    },
    newStatus: {
      type: String,
      trim: true,
      default: "",
    },
    notes: {
      type: String,
      trim: true,
      default: "",
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    performedByName: {
      type: String,
      trim: true,
      default: "",
    },
    performedByRole: {
      type: String,
      trim: true,
      default: "",
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const repairSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
    },
    device: {
      type: String,
      required: true,
      trim: true,
    },
    issue: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["Received", "Diagnosing", "In Progress", "Ready", "Delivered"],
      default: "Received",
    },
    technician: {
      type: String,
      trim: true,
      default: "",
    },
    technicianId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    assignedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    diagnosisNotes: {
      type: String,
      trim: true,
      default: "",
    },
    workPerformed: {
      type: String,
      trim: true,
      default: "",
    },
    partsReplaced: {
      type: String,
      trim: true,
      default: "",
    },
    remarks: {
      type: String,
      trim: true,
      default: "",
    },
    activityHistory: {
      type: [activityItemSchema],
      default: [],
    },
  },
  { timestamps: true }
);

const Repair = mongoose.model("Repair", repairSchema);

module.exports = Repair;
