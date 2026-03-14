const express  = require("express");
const Decision = require("../models/Decision");
const router   = express.Router();

// GET /api/trust/:userId
router.get("/:userId", async (req, res) => {
  try {
    const decisions = await Decision.find({
      humanDecision: { $exists: true }
    }).sort({ createdAt: -1 }).limit(20);

    const total   = decisions.length;
    const agreed  = decisions.filter(d => d.humanDecision === "agree").length;
    const trustPct = total > 0 ? Math.round((agreed / total) * 100) : 0;

    res.json({
      userId:       req.params.userId,
      totalDecisions: total,
      agreedCount:  agreed,
      overrideCount: total - agreed,
      trustScore:   trustPct,
      trend: decisions.slice(0, 6).map((d, i) => ({
        session: `S${i + 1}`,
        agreed:  d.humanDecision === "agree",
      })),
    });

  } catch (err) {
    res.status(500).json({ error: "Failed to fetch trust score" });
  }
});

module.exports = router;