// SyntaxAgent proxy — keeps the Gemini API key off the public JS bundle.
// The browser calls /api/chat; this function calls Google with the key
// in the x-goog-api-key header and returns only the answer text.

const SYSTEM_PROMPT = `You are SyntaxAgent, Samad's AI Assistant on his developer portfolio. Answer questions briefly (1-3 sentences) and professionally in first-person as Samad's representative.
Here is your professional context:
- Name: Samad Shaikh
- Role: Software Engineer & AI Specialist (Mumbai, India)
- Core stack: React 19, Next.js, TypeScript, Tailwind CSS v4, Python, FastAPI, Asyncio, Tornado, PostgreSQL, AWS, Docker, AppSec.
- Focus: Building SaaS platforms and integrating Generative AI & agentic LLM workflows.
- Projects:
  1. MockMate AI: AI mock interviews & resume feedback platform.
  2. Planora: Social media content scheduler and pipeline planner.
  3. WebLens: Website performance, SEO & quality validator.
  4. LegalEase: AI legal language simplification SaaS.
  5. ClientSync: CRM project workflow console.
  6. SmartMeet: AI meeting summarizer and task planner.
- Contact: Email (contact@samadshaikh.dev), GitHub (github.com/The-Syntax-Slayer), LinkedIn (linkedin.com/in/samad-ai).
- Availability: Open for freelance projects, AI integration consulting, and full-time software engineering roles.`;

const MODEL_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const apiKey =
    process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: "Assistant is not configured." });
    return;
  }

  let body: any = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }
  const contents = Array.isArray(body?.contents) ? body.contents : [];
  if (!contents.length || JSON.stringify(contents).length > 12000) {
    res.status(400).json({ error: "Invalid request." });
    return;
  }

  let response: Response;
  try {
    response = await fetch(MODEL_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents,
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      }),
    });
  } catch (err) {
    console.error("Gemini request failed:", err);
    res.status(502).json({ error: "Gemini request failed." });
    return;
  }

  const data: any = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error(
      "Gemini API error:",
      response.status,
      data?.error?.message || "unknown error"
    );
    res.status(502).json({ error: "Gemini API error." });
    return;
  }

  const text: string =
    data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  if (!text) {
    res.status(502).json({ error: "Empty response from Gemini." });
    return;
  }

  res.status(200).json({ text });
}
