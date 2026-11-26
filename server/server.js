
const express = require("express");
const { rateLimit } = require("express-rate-limit");

const app = express();

app.disable("x-powered-by");
app.use(express.json({ limit: "1mb" }));

app.use("/api/", rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false
}));

app.get("/", (_req, res) => {
  res.json({
    name: "TIA AI Backend",
    status: "online"
  });
});

app.post("/api/generate", async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(503).json({
        error: "Gemini API is not configured"
      });
    }

    const { contents, systemInstruction, tools, model } = req.body;

    if (!Array.isArray(contents) || contents.length === 0) {
      return res.status(400).json({
        error: "Invalid conversation contents"
      });
    }

    const selectedModel =
      process.env.GEMINI_MODEL || "gemini-flash-latest";

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${selectedModel}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          contents,
          systemInstruction,
          tools
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: "Gemini request failed",
        details: data.error?.message || "Unknown error"
      });
    }

    res.json(data);
  } catch (error) {
    console.error("Backend error:", error.message);

    res.status(500).json({
      error: "Internal server error"
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`TIA AI Backend running on port ${PORT}`);
});
