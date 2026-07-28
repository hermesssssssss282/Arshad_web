import express from "express";
import path from "path";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "10mb" }));

// Initialize Gemini Client
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
};

// API Endpoint 1: Weakness Analysis
app.post("/api/ai/analyze-weaknesses", async (req, res) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(400).json({
        error: "کلید API Gemini یافت نشد. لطفاً کلید API را بررسی کنید.",
      });
    }

    const { courses, leitnerStats, studyHours, habits } = req.body;

    const prompt = `شما یک مشاور و رتبه برتر کنکور کارشناسی ارشد بیوتکنولوژی و علوم پزشکی هستید.
اطلاعات زیر از وضعیت مطالعه داوطلب استخراج شده است:

اطلاعات دروس و سرفصل‌ها:
${JSON.stringify(courses, null, 2)}

آمار لایتنر و مرورها:
${JSON.stringify(leitnerStats, null, 2)}

ساعات مطالعه:
${JSON.stringify(studyHours, null, 2)}

وضعیت روتین‌های روزانه:
${JSON.stringify(habits, null, 2)}

لطفاً یک گزارش تحلیلی کاملاً فارسی، دلسوزانه، حرفه‌ای و کاربردی ارائه دهید شامل:
۱. تحلیل نقاط ضعف اصلی (دروس یا سرفصل‌هایی که کم مطالعه شده یا در خانه‌های پایین لایتنر مانده‌اند).
۲. تحلیل وضعیت روتین‌های روزانه و لایتنر.
۳. ۳ راهکار عملی و فوری برای بهبود درصدها و توازن مطالعه.
۴. پیام انگیزشی کوتاه.

متن را بسیار شکیل و با بخش‌بندی خوانا (تست، مارک‌داون یا تیترهای مشخص) بنویسید.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: prompt,
    });

    res.json({ result: response.text });
  } catch (error: any) {
    console.error("Error in analyze-weaknesses:", error);
    res.status(500).json({ error: error?.message || "خطا در ارتباط با هوش مصنوعی" });
  }
});

// API Endpoint 2: Weekly Schedule Generation
app.post("/api/ai/weekly-schedule", async (req, res) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(400).json({
        error: "کلید API Gemini یافت نشد. لطفاً کلید API را بررسی کنید.",
      });
    }

    const { courses, targetDailyHours, daysToExam } = req.body;

    const prompt = `شما مشاور ارشد برنامه‌ریزی کنکور ارشد پزشکی و بیوتکنولوژی هستید.
روزهای باقی‌مانده تا کنکور: ${daysToExam} روز
هدف مطالعه روزانه: ${targetDailyHours} ساعت
دروس و ضرایب/اولویت‌ها:
${JSON.stringify(courses, null, 2)}

لطفاً یک برنامه هفتگی پیشنهادی کاملاً متوازن (شنبه تا جمعه) آماده کنید.
برای هر روز، باکس‌های زمانی مطالعه، پومودورو، مرور لایتنر و واژگان زبان را مشخص کنید.
برنامه را با فورمت جدول یا لیست روزانه بسیار منظم به زبان فارسی ارائه دهید.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: prompt,
    });

    res.json({ result: response.text });
  } catch (error: any) {
    console.error("Error in weekly-schedule:", error);
    res.status(500).json({ error: error?.message || "خطا در ارتباط با هوش مصنوعی" });
  }
});

// API Endpoint 3: Interactive Chat Assistant
app.post("/api/ai/chat", async (req, res) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(400).json({
        error: "کلید API Gemini یافت نشد.",
      });
    }

    const { messages } = req.body;

    const formattedContents = messages.map((m: { role: string; content: string }) => ({
      role: m.role === "user" ? "user" : "model",
      parts: [{ text: m.content }],
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: formattedContents,
      config: {
        systemInstruction:
          "شما دستیار هوشمند و مشاور تخصصی کنکور کارشناسی ارشد بیوتکنولوژی، زیست‌شناسی سلولی مولکولی، بیوشیمی، ژنتیک و زبان عمومی پزشکی هستید. به سوالات داوطلب به زبان فارسی روان، دقیق و علمی پاسخ دهید. اگر کلمات انگلیسی تخصصی یا نکات کنکوری خواست، پاسخ کامل ارائه دهید.",
      },
    });

    res.json({ result: response.text });
  } catch (error: any) {
    console.error("Error in AI chat:", error);
    res.status(500).json({ error: error?.message || "خطا در ارتباط با هوش مصنوعی" });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
