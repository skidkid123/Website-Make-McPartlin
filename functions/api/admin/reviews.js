const headers = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers });

async function authorized(request, env) {
  const expected = env.ADMIN_TOKEN || "";
  const supplied = request.headers.get("Authorization") || "";
  const token = supplied.startsWith("Bearer ") ? supplied.slice(7) : "";
  if (!expected || !token) return false;
  const enc = new TextEncoder();
  const [a, b] = await Promise.all([crypto.subtle.digest("SHA-256", enc.encode(expected)), crypto.subtle.digest("SHA-256", enc.encode(token))]);
  const x = new Uint8Array(a), y = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

export async function onRequestGet({ request, env }) {
  if (!(await authorized(request, env))) return json({ error: "Not authorised." }, 401);
  if (!env.DB) return json({ error: "Database binding DB is missing." }, 503);
  const result = await env.DB.prepare("SELECT id, name, rating, review, created_at FROM reviews WHERE status = 'pending' ORDER BY created_at ASC LIMIT 100").all();
  return json({ reviews: result.results || [] });
}

export async function onRequestPatch({ request, env }) {
  if (!(await authorized(request, env))) return json({ error: "Not authorised." }, 401);
  if (!env.DB) return json({ error: "Database binding DB is missing." }, 503);
  let input;
  try { input = await request.json(); } catch { return json({ error: "Invalid request." }, 400); }
  const id = Number(input.id);
  const status = input.status;
  if (!Number.isInteger(id) || id < 1 || !["approved", "rejected"].includes(status)) return json({ error: "Choose a review and approve or reject it." }, 400);
  const result = await env.DB.prepare("UPDATE reviews SET status = ? WHERE id = ? AND status = 'pending'").bind(status, id).run();
  if (!result.meta?.changes) return json({ error: "That pending review was not found." }, 404);
  return json({ updated: true, status });
}
