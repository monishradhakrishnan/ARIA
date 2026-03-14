const express  = require("express");
const Decision = require("../models/Decision");
const Override = require("../models/Override");
const router   = express.Router();

router.post("/", async (req, res) => {
  const { decisionId, userId, humanDecision, overrideReason, factorCorrections, domain } = req.body;

  try {
    await Decision.findByIdAndUpdate(decisionId, { humanDecision, overrideReason });

    if (factorCorrections && factorCorrections.length > 0) {
      const signals = factorCorrections.map((fc) => ({
        decisionId,
        userId,
        factor:       fc.factor,
        ariaWeight:   Number(fc.ariaWeight),
        expertWeight: Number(fc.expertWeight),
        reason:       overrideReason,
        domain:       domain || "medical",
      }));
      await Override.insertMany(signals);
      console.log(`Saved ${signals.length} override signals to DB`);
    } else {
      await Override.create({
        decisionId,
        userId,
        factor:       "general",
        ariaWeight:   50,
        expertWeight: 0,
        reason:       overrideReason,
        domain:       domain || "medical",
      });
      console.log("Saved general override signal");
    }

    res.json({ success: true, message: "Override logged. ARIA will learn from this." });

  } catch (err) {
    console.error("Override error:", err.message);
    res.status(500).json({ error: "Failed to log override" });
  }
});

module.exports = router;