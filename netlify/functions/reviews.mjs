import { getStore } from "@netlify/blobs";
export default async (req) => {
  const store = getStore({ name: "reviews", consistency: "strong" });
  if (req.method === "GET") {
    const { blobs } = await store.list();
    const all = await Promise.all(blobs.map((b) => store.get(b.key, { type: "json" })));
    return Response.json(all.filter(Boolean).sort((a, b) => b.at - a.at));
  }
  if (req.method !== "POST") return new Response(null, { status: 405 });
  const r = await fetch(new URL("/.netlify/identity/user", req.url), {
    headers: { authorization: req.headers.get("authorization") || "" },
  });
  if (!r.ok) return Response.json({ error: "Masuk dulu untuk memberi ulasan." }, { status: 401 });
  const user = await r.json();
  const b = await req.json().catch(() => ({}));
  const stars = Number(b.stars), text = String(b.text || "").trim().slice(0, 300);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5 || !text)
    return Response.json({ error: "Pilih bintang dan tulis komentar." }, { status: 400 });
  const name = String(user.user_metadata?.full_name || "Member").slice(0, 40);
  await store.setJSON(user.id, { name, stars, text, at: Date.now() });
  return Response.json({ ok: true });
};
export const config = { path: "/api/reviews" };
