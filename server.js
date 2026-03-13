import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import Groq from "groq-sdk";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY
});

app.post("/ai-advice", async (req, res) => {
  try {
    const { crop, bestCrop, score, recommendation } = req.body;

    const prompt = `
Explain this soil analysis result for a farmer in **1 short sentences only**.

Crop: ${crop}
Best Crop: ${bestCrop}
Suitability Score: ${score}
Fertilizer Recommendation: ${recommendation}

Give a short explanation (1-2 sentences only).
`;

    const response = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        {
          role: "user",
          content: prompt
        }
      ]
    });

    res.json({
      advice: response.choices[0].message.content
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "AI failed" });
  }
});

app.listen(3000, () => {
  console.log("Server running on port 3000");
});