
const mongoose = require("mongoose");

const DecisionSchema = new mongoose.Schema({
  patientId:      { type: String, required: true },
  question:       { type: String, required: true },
  patientData:    { type: Object, required: true },

  // ARIA's response
  recommendation: { type: String },
  confidence:     { type: Number },   // 0–100
  narration:      { type: String },
  devilsAdvocate: { type: String },
  blindSpots:     { type: [String] },
  factors: [{
    factor:  String,
    weight:  Number,   // 0–100
    impact:  String,   // "high" | "medium" | "low"
    detail:  String,
  }],

  // Human action
  humanDecision:  { type: String },   // "agree" | "override" | "escalate"
  overrideReason: { type: String },
  createdAt:      { type: Date, default: Date.now },
});

module.exports = mongoose.model("Decision", DecisionSchema);