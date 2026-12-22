import { db } from "./lib";
// keeps the sign-up photo until the account is signed in (e.g. after email confirmation)
const KEY = "/pending-avatar";
export async function keepPhoto(file: File, email: string) {
  await (await caches.open("alap-photo")).put(KEY, new Response(file, { headers: { "content-type": file.type, "x-email": encodeURIComponent(email.toLowerCase()) } }));
}
export async function usePhoto(id: string, email: string) {
  try {
    const cache = await caches.open("alap-photo"), res = await cache.match(KEY);
    if (!res || res.headers.get("x-email") !== encodeURIComponent(email.toLowerCase())) return;
    const file = await res.blob(), path = `${id}/${crypto.randomUUID()}`;
    if ((await db.storage.from("avatars").upload(path, file, { contentType: file.type })).error) return;
    if (!(await db.from("profiles").update({ avatar: path }).eq("id", id)).error) await cache.delete(KEY);
  } catch {}
}
