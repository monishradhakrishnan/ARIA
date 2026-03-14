const express  = require("express");
const axios    = require("axios");
const Decision = require("../models/Decision");
const Override = require("../models/Override");
const router   = express.Router();

const getPastOverrides = async (domain) => {
  try {
    const overrides = await Override.find({ domain })
      .limit(20)
      .sort({ createdAt: -1 });

    if (overrides.length === 0) return "";

    const factorMap = {};
    overrides.forEach((o) => {
      if (!factorMap[o.factor]) {
        factorMap[o.factor] = { total: 0, count: 0, reasons: [] };
      }
      factorMap[o.factor].total += Number(o.expertWeight);
      factorMap[o.factor].count += 1;
      factorMap[o.factor].reasons.push(o.reason);
    });

    const summary = Object.entries(factorMap).map(([factor, data]) => {
      const avgWeight = Math.round(data.total / data.count);
      const reasons   = [...new Set(data.reasons)].join("; ");
      return `- Factor "${factor}": experts rate this at ${avgWeight}%. Reason: "${reasons}". Adjust accordingly.`;
    }).join("\n");

    return `\n\nCRITICAL — Learn from these expert corrections:\n${summary}\nDo NOT repeat past mistakes.`;

  } catch (e) {
    console.error("getPastOverrides error:", e.message);
    return "";
  }
};

router.post("/", async (req, res) => {
  const { patientId, question, patientData, domain = "medical", userId } = req.body;

  try {
    const pastLearning = await getPastOverrides(domain);
    console.log("Past learning injected:", pastLearning || "none");

    const userMessage = `You are ARIA, a medical AI decision co-pilot.
Patient ID: ${patientId}
Decision question: ${question}
Patient data: ${JSON.stringify(patientData, null, 2)}
${pastLearning}

YOU MUST respond with ONLY a valid JSON object. No text before or after. No markdown. Start with { and end with }.

{
  "recommendation": "clear action to take",
  "confidence": 78,
  "narration": "explain reasoning in plain language and flag blind spots",
  "devils_advocate": "argue strongly against your own recommendation",
  "blind_spots": ["gap 1", "gap 2"],
  "factors": [
    { "factor": "factor name", "weight": 92, "impact": "high", "detail": "one sentence" }
  ]
}`;

    const groqRes = await axios.post(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        model: "llama-3.3-70b-versatile",
        messages: [{ role: "user", content: userMessage }],
        max_tokens: 1000,
        temperature: 0.3,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
          "Content-Type": "application/json",
        },
      }
    );

    const raw = groqRes.data.choices[0].message.content;
    console.log("Raw Groq response:", raw);

    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON found in Groq response");

    const aria = JSON.parse(jsonMatch[0]);

    const decision = await Decision.create({
      patientId,
      question,
      patientData,
      recommendation: aria.recommendation,
      confidence:     aria.confidence,
      narration:      aria.narration,
      devilsAdvocate: aria.devils_advocate,
      blindSpots:     aria.blind_spots,
      factors:        aria.factors,
    });

    res.json({ success: true, decisionId: decision._id, aria });

  } catch (err) {
    console.error("ARIA error:", err.response?.data || err.message);
    res.status(500).json({
      error:  "ARIA failed to respond",
      detail: err.response?.data || err.message,
    });
  }
});

module.exports = router;