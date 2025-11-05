import crypto from "crypto";
import jwt from "jsonwebtoken";

const { SUPABASE_URL, SUPABASE_SERVICE_KEY, SUPABASE_JWT_SECRET, TG_BOT_TOKEN } = process.env;

function verifyTelegramInitData(initData) {
  if (!initData) throw new Error("No initData");
  const url = new URLSearchParams(initData);
  const hash = url.get("hash");
  url.delete("hash");
  const dataCheckString = [...url.entries()]
    .sort(([a],[b]) => a.localeCompare(b))
    .map(([k,v]) => `${k}=${v}`)
    .join("\n");

  const secretKey = crypto.createHmac("sha256", "WebAppData").update(TG_BOT_TOKEN).digest();
  const calcHash = crypto.createHmac("sha256", secretKey).update(dataCheckString).digest("hex");
  if (calcHash !== hash) throw new Error("Bad initData");

  const user = JSON.parse(url.get("user") || "{}");
  if (!user.id) throw new Error("Bad user payload");
  return { tg_user_id: user.id, username: user.username || null };
}

async function ensureUserMapping(tg_user_id, username) {
  const headers = {
    apikey: SUPABASE_SERVICE_KEY,
    Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
    "Content-Type": "application/json",
    Prefer: "resolution=merge-duplicates",
  };

  const res = await fetch(`${SUPABASE_URL}/rest/v1/telegram_users?tg_user_id=eq.${tg_user_id}`, { headers });
  const existing = await res.json();
  if (Array.isArray(existing) && existing.length) return existing[0].user_id;

  const user_id = crypto.randomUUID();
  await fetch(`${SUPABASE_URL}/rest/v1/profiles`, {
    method: "POST", headers,
    body: JSON.stringify([{ user_id, display_name: username, timezone: "Europe/Moscow" }]),
  });
  await fetch(`${SUPABASE_URL}/rest/v1/telegram_users`, {
    method: "POST", headers,
    body: JSON.stringify([{ tg_user_id, user_id }]),
  });
  return user_id;
}

export default async function handler(req, res) {
  try {
    if (req.method !== "POST") return res.status(405).json({ error: "Method Not Allowed" });
    const { initData } = req.body || {};
    const { tg_user_id, username } = verifyTelegramInitData(initData);
    const user_id = await ensureUserMapping(tg_user_id, username);
    const token = jwt.sign({ sub: user_id, role: "authenticated" }, SUPABASE_JWT_SECRET, {
      expiresIn: "30d", issuer: "telegram-webapp",
    });
    res.status(200).json({ access_token: token });
  } catch (e) {
    res.status(400).json({ error: e.message || "Auth failed" });
  }
}
