// Dental Library worker: static assets + Malocclusion screening API (Workers AI).
// The image is processed in memory only and never stored.
const MODEL = "@cf/meta/llama-3.2-11b-vision-instruct";
const MAX_BYTES = 1500000;
const hits = new Map();

const FINDINGS = [
  "deep_bite", "anterior_open_bite", "edge_to_edge_bite",
  "anterior_crossbite", "posterior_crossbite",
  "midline_diastema", "spacing", "crowding", "midline_shift"
];

const PROMPT = `You are a dental screening assistant looking at a frontal intraoral photo (teeth in occlusion, front view).
Check ONLY these malocclusion traits, using these definitions:
- deep_bite: upper incisors cover more than half of the lower incisors.
- anterior_open_bite: no vertical overlap of front teeth, visible gap.
- edge_to_edge_bite: upper and lower incisor edges meet tip to tip.
- anterior_crossbite: one or more upper front teeth sit behind the lower front teeth.
- posterior_crossbite: upper back teeth sit inside the lower back teeth.
- midline_diastema: clear gap between the two upper central incisors.
- spacing: clear gaps between teeth (not the midline).
- crowding: overlapping, rotated or displaced teeth.
- midline_shift: upper and lower dental midlines clearly not aligned.
Report ONLY traits that are clearly visible. Skip anything uncertain. Do not invent findings.
If the photo does not clearly show teeth in occlusion from the front, return {"usable":false,"findings":[]}.
Reply with JSON ONLY, no other text, in exactly this shape:
{"usable":true,"findings":[{"type":"crowding","confidence":0.8,"box":{"x":300,"y":350,"w":400,"h":250}}]}
Coordinates are integers 0-1000 relative to image width/height (x,y = top-left of the box around the involved teeth).
confidence is 0-1; only include findings with confidence >= 0.6.`;

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}

function rateLimited(ip) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter(t => now - t < 3600000);
  if (arr.length >= 8) return true;
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 5000) hits.clear();
  return false;
}

function parseFindings(text) {
  if (!text) return null;
  const m = String(text).match(/\{[\s\S]*\}/);
  if (!m) return null;
  let data;
  try { data = JSON.parse(m[0]); } catch { return null; }
  if (data.usable === false) return { usable: false, findings: [] };
  const out = [];
  for (const f of Array.isArray(data.findings) ? data.findings : []) {
    if (!FINDINGS.includes(f.type)) continue;
    const conf = Number(f.confidence);
    if (!isFinite(conf) || conf < 0.6) continue;
    const b = f.box || {};
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(v) || 0)));
    const x = clamp(b.x, 0, 980), y = clamp(b.y, 0, 980);
    const w = clamp(b.w, 20, 1000 - x), h = clamp(b.h, 20, 1000 - y);
    out.push({ type: f.type, confidence: Math.round(conf * 100) / 100, box: { x, y, w, h } });
    if (out.length >= 9) break;
  }
  return { usable: true, findings: out };
}

async function runModel(env, bytes) {
  const input = { prompt: PROMPT, image: [...bytes], max_tokens: 512 };
  try {
    return await env.AI.run(MODEL, input);
  } catch (e) {
    // Meta vision model may require a one-time license agreement.
    if (/agree|license/i.test(String(e && e.message))) {
      await env.AI.run(MODEL, { prompt: "agree" });
      return await env.AI.run(MODEL, input);
    }
    throw e;
  }
}

async function screening(request, env) {
  if (request.method !== "POST") return json({ error: "method" }, 405);
  if (!env.AI) return json({ error: "not_enabled" }, 503);
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  if (rateLimited(ip)) return json({ error: "rate_limit" }, 429);
  let body;
  try { body = await request.json(); } catch { return json({ error: "bad_request" }, 400); }
  const b64 = String(body.image || "").replace(/^data:image\/\w+;base64,/, "");
  if (!b64 || b64.length > MAX_BYTES * 1.4) return json({ error: "too_large" }, 413);
  let bytes;
  try {
    const bin = atob(b64);
    if (bin.length > MAX_BYTES) return json({ error: "too_large" }, 413);
    bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
  } catch { return json({ error: "bad_image" }, 400); }
  let result;
  try {
    result = await runModel(env, bytes);
  } catch (e) {
    return json({ error: "ai_unavailable", detail: String(e && e.message || e).slice(0, 200) }, 502);
  }
  const parsed = parseFindings(result && (result.response || result.description || ""));
  if (!parsed) return json({ error: "unparsed" }, 502);
  return json(parsed);
}

// Pagefind search (trial, added 2026-12-21; remove this block, the
// pagefind-b64/ folder, the search card in index.html and the
// "/pagefind/*" run_worker_first entry to undo).
// Index files are stored base64-encoded as text because the GitHub
// snapshot route only carries UTF-8 files; decoded here on request.
const PF_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};
async function pagefindAsset(request, env, url) {
  const rel = decodeURIComponent(url.pathname.slice("/pagefind/".length));
  if (!/^[A-Za-z0-9._\/-]+$/.test(rel) || rel.includes("..")) {
    return new Response("Not found", { status: 404 });
  }
  const assetUrl = new URL("/pagefind-b64/" + rel + ".b64.txt", url.origin);
  const res = await env.ASSETS.fetch(new Request(assetUrl, { method: "GET" }));
  if (!res.ok) return new Response("Not found", { status: 404 });
  const b64 = (await res.text()).trim();
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const ext = rel.slice(rel.lastIndexOf("."));
  return new Response(bytes, {
    headers: {
      "content-type": PF_TYPES[ext] || "application/octet-stream",
      "cache-control": "public, max-age=86400"
    }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/screening") return screening(request, env);
    if (url.pathname === "/api/health") return json({ ok: true, ai: Boolean(env.AI) });
    if (url.pathname.startsWith("/pagefind/")) return pagefindAsset(request, env, url);
    return env.ASSETS.fetch(request);
  }
};
