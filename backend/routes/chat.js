const express = require("express");
const axios   = require("axios");
const router  = express.Router();

router.post("/", async (req, res) => {
  const { message } = req.body;
  try {
    const groqRes = await axios.post(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        model: "llama-3.3-70b-versatile",
        messages: [
          { role: "system", content: "You are ARIA, a medical AI decision co-pilot. Answer clearly and concisely in plain language. Always remind users that final decisions rest with the human expert." },
          { role: "user", content: message },
        ],
        max_tokens: 500,
        temperature: 0.5,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
          "Content-Type": "application/json",
        },
      }
    );
    const reply = groqRes.data.choices[0].message.content;
    res.json({ reply });
  } catch (err) {
    console.error("Chat error:", err.response?.data || err.message);
    res.status(500).json({ error: "Chat failed" });
  }
});

module.exports = router;