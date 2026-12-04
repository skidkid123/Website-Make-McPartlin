const BASE_COUNT = 56;
const BASE_TOTAL = 56 * 5;
const headers = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers });

export async function onRequestGet({ env }) {
  if (!env.DB) return json({ error: "Database binding DB is missing." }, 503);
  const [totals, rows] = await Promise.all([
    env.DB.prepare("SELECT COUNT(*) AS count, COALESCE(SUM(rating), 0) AS stars FROM reviews WHERE status = 'approved'").first(),
    env.DB.prepare("SELECT name, rating, review, created_at FROM reviews WHERE status = 'approved' ORDER BY created_at DESC LIMIT 8").all()
  ]);
  const localCount = Number(totals?.count || 0);
  const reviewCount = BASE_COUNT + localCount;
  const average = (BASE_TOTAL + Number(totals?.stars || 0)) / reviewCount;
  return json({ average: Number(average.toFixed(1)), reviewCount, localCount, reviews: rows.results || [] });
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: "Database binding DB is missing." }, 503);
  let input;
  try { input = await request.json(); } catch { return json({ error: "Please send a valid review." }, 400); }
  if (typeof input.website === "string" && input.website.trim()) return json({ received: true }, 202);
  const name = typeof input.name === "string" ? input.name.trim().replace(/\s+/g, " ") : "";
  const review = typeof input.review === "string" ? input.review.trim() : "";
  const rating = Number(input.rating);
  if (name.length < 2 || name.length > 60) return json({ error: "Enter a display name between 2 and 60 characters." }, 400);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return json({ error: "Choose a rating from 1 to 5." }, 400);
  if (review.length < 10 || review.length > 1200) return json({ error: "Write a review between 10 and 1,200 characters." }, 400);
  await env.DB.prepare("INSERT INTO reviews (name, rating, review, status, created_at) VALUES (?, ?, ?, 'pending', ?)")
    .bind(name, rating, review, new Date().toISOString()).run();
  return json({ received: true, status: "pending" }, 202);
}
