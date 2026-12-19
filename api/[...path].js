const UPSTREAM = "https://generativelanguage.googleapis.com";

function rawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

export default async function handler(req, res) {
  const auth = req.headers.authorization || "";
  const token = auth.replace(/^Bearer\s+/i, "").trim();
  const custom = (req.headers["x-agora-secret"] || "").trim();

  if (token !== process.env.AGORA_SECRET && custom !== process.env.AGORA_SECRET) {
    res.status(403).json({ error: { message: "forbidden", code: 403 } });
    return;
  }

  const seg = req.query.path;
  const parts = Array.isArray(seg) ? seg : seg ? [seg] : [];
  const path = "/" + parts.join("/");

  const qIndex = req.url.indexOf("?");
  const search = qIndex >= 0 ? req.url.slice(qIndex) : "";
  const target = UPSTREAM + path + search;

  const isOpenai = path.startsWith("/v1beta/openai");

  const headers = {};
  for (const [k, v] of Object.entries(req.headers)) {
    const lower = k.toLowerCase();
    if (lower === "host" || lower === "authorization") continue;
    if (lower === "x-agora-secret" || lower === "x-goog-api-key") continue;
    if (lower === "content-length" || lower === "connection") continue;
    headers[k] = v;
  }

  if (isOpenai) {
    headers["authorization"] = "Bearer " + process.env.GEMINI_KEY;
  } else {
    headers["x-goog-api-key"] = process.env.GEMINI_KEY;
  }

  let body;
  if (!["GET", "HEAD"].includes(req.method)) {
    body = await rawBody(req);
  }

  let upstream;
  try {
    upstream = await fetch(target, { method: req.method, headers, body });
  } catch (e) {
    res.status(502).json({ error: { message: "upstream failed: " + e.message, code: 502 } });
    return;
  }

  res.status(upstream.status);
  const ct = upstream.headers.get("content-type");
  if (ct) res.setHeader("content-type", ct);

  if (!upstream.body) {
    res.end();
    return;
  }

  const reader = upstream.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    res.write(Buffer.from(value));
  }
  res.end();
}
