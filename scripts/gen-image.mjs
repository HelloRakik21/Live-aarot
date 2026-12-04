// Usage: node scripts/gen-image.mjs "<prompt>" <output-path>
// Reads GEMINI_API_KEY (and optional GEMINI_IMAGE_MODEL) from .env.local
import { readFileSync, writeFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).replace(/^["']|["']$/g, "")]),
);
const key = env.GEMINI_API_KEY;
const model = env.GEMINI_IMAGE_MODEL || "gemini-3.1-flash-image";
const [prompt, out] = process.argv.slice(2);
if (!key || !prompt || !out) { console.error('Usage: node scripts/gen-image.mjs "<prompt>" <output>  (needs GEMINI_API_KEY in .env.local)'); process.exit(1); }

const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
  method: "POST",
  headers: { "x-goog-api-key": key, "content-type": "application/json" },
  body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
});
const json = await res.json();
if (!res.ok) { console.error("API error:", JSON.stringify(json.error ?? json, null, 2)); process.exit(1); }
const part = json.candidates?.[0]?.content?.parts?.find((p) => p.inlineData || p.inline_data);
const data = (part?.inlineData ?? part?.inline_data)?.data;
if (!data) { console.error("No image in response:", JSON.stringify(json).slice(0, 600)); process.exit(1); }
writeFileSync(out, Buffer.from(data, "base64"));
console.log("saved", out, `(${model})`);
