// Voice Saathi server: serves the built web app and an OPTIONAL AI helper.
// Everything works without any API key. Without a key the AI route answers "key not set".
import express from "express";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildAiRequest, parseAiAnswer, readAiConfig, validateInterpretBody } from "./ai.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(here, "..", "dist");
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || "0.0.0.0";
const ai = readAiConfig(process.env);

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "8kb" }));
app.use((_req, res, next) => {
  res.set("X-Content-Type-Options", "nosniff");
  res.set("Referrer-Policy", "no-referrer");
  res.set("Permissions-Policy", "microphone=(self), camera=(self)");
  next();
});

app.get("/api/health", (_req, res) => res.json({ ok: true, app: "voice-saathi" }));
app.get("/api/config", (_req, res) => res.json({ aiEnabled: ai.enabled }));

app.post("/api/interpret", async (req, res) => {
  if (!ai.enabled) return res.status(503).json({ error: "AI key not set" });
  const input = validateInterpretBody(req.body);
  if (!input) return res.status(400).json({ error: "Invalid request" });
  try {
    const reply = await fetch(`${ai.baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${ai.apiKey}` },
      body: JSON.stringify(buildAiRequest(ai.model, input)),
      signal: AbortSignal.timeout(8000),
    });
    if (!reply.ok) return res.status(502).json({ error: "AI service error" });
    const data = await reply.json();
    const parsed = parseAiAnswer(data?.choices?.[0]?.message?.content, input);
    return res.json(parsed);
  } catch {
    return res.status(502).json({ error: "AI service unreachable" });
  }
});

app.use("/api", (_req, res) => res.status(404).json({ error: "Not found" }));

if (!existsSync(path.join(distDir, "index.html"))) {
  console.error("Web app is not built. Run `npm run build` first.");
  process.exit(1);
}
app.use(express.static(distDir));
// Any other address shows the app itself.
app.use((_req, res) => res.sendFile(path.join(distDir, "index.html")));
// Bad requests get a short answer, never internal details.
app.use((error, _req, res, _next) => res.status(error.status || 500).json({ error: "Invalid request" }));

const server = app.listen(PORT, HOST, (error) => {
  if (error) throw error;
  console.log(`Voice Saathi running at http://localhost:${PORT} (AI helper: ${ai.enabled ? "on" : "key not set"})`);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
