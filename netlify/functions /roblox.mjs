const json = (d, s = 200) => Response.json(d, { status: s });
export default async (req) => {
  if (req.method !== "POST") return json({ error: "Metode tidak didukung" }, 405);
  const origin = req.headers.get("origin");
  if (origin && origin !== new URL(req.url).origin) return json({ error: "Ditolak" }, 403);
  try {
    const b = await req.json();
    if (b.action === "user") {
      let id = /^\d+$/.test(b.q) ? b.q : null;
      if (!id) {
        const r = await fetch("https://users.roblox.com/v1/usernames/users", {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ usernames: [b.q] }),
        });
        id = (await r.json()).data?.[0]?.id;
      }
      if (!id) return json({ error: "Akun tidak ditemukan" }, 404);
      const u = await (await fetch(`https://users.roblox.com/v1/users/${id}`)).json();
      if (!u.id) return json({ error: "Akun tidak ditemukan" }, 404);
      const t = await (await fetch(`https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${u.id}&size=150x150&format=Png`)).json();
      return json({ id: u.id, name: u.name, display: u.displayName, avatar: t.data?.[0]?.imageUrl });
    }
    const headers = { "x-api-key": b.key };
    let r;
    if (b.action === "upload") {
      const form = new FormData();
      form.append("request", JSON.stringify({
        assetType: "Image", displayName: String(b.name).slice(0, 50), description: "RKZ SOCIETY skybox",
        creationContext: { creator: { userId: String(b.userId) } },
      }));
      form.append("fileContent", new Blob([Buffer.from(b.png, "base64")], { type: "image/png" }), "face.png");
      r = await fetch("https://apis.roblox.com/assets/v1/assets", { method: "POST", headers, body: form });
    } else if (b.action === "op" && /^[\w-]+$/.test(b.op)) {
      r = await fetch(`https://apis.roblox.com/assets/v1/operations/${b.op}`, { headers });
    } else return json({ error: "Permintaan tidak dikenal" }, 400);
    const d = await r.json().catch(() => ({}));
    return r.ok ? json(d) : json({ error: d.message || `Roblox menolak (${r.status})` }, r.status);
  } catch {
    return json({ error: "Server gagal memproses" }, 500);
  }
};
export const config = { path: "/api/roblox" };
