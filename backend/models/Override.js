const mongoose = require("mongoose");

const OverrideSchema = new mongoose.Schema({
  decisionId:    { type: mongoose.Schema.Types.ObjectId, ref: "Decision" },
  userId:        { type: String },
  factor:        { type: String },       // which factor was wrong
  ariaWeight:    { type: Number },       // what ARIA said
  expertWeight:  { type: Number },       // what expert corrected it to
  reason:        { type: String },       // why they overrode
  domain:        { type: String },       // "medical" | "finance" | "hr"
  createdAt:     { type: Date, default: Date.now },
});

module.exports = mongoose.model("Override", OverrideSchema);