// Supabase Edge Function "send-push" (JWT verification OFF; protected by HOOK_SECRET)
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
const env = (k: string) => Deno.env.get(k)!;
webpush.setVapidDetails("mailto:sadmansayebaryan@gmail.com", env("VAPID_PUBLIC"), env("VAPID_PRIVATE"));
const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));
const TEXT: Record<string, string[]> = {
  donor_on_way: ["A donor is on the way", "একজন দাতা আসছেন"],
  donor_arrived: ["A donor has arrived", "একজন দাতা পৌঁছেছেন"],
  can_donate_again: ["You can donate blood again", "আপনি আবার রক্ত দিতে পারেন"],
  blood_needed: ["Blood needed near you", "আপনার কাছে রক্ত প্রয়োজন"],
  donor_accepted: ["A donor accepted", "একজন দাতা রাজি হয়েছেন"],
  confirm_donation: ["Please confirm your donation", "আপনার রক্তদান নিশ্চিত করুন"],
  contact_request: ["Someone asked for your number", "কেউ আপনার নম্বর চাইছেন"],
  contact_accepted: ["A donor shared their number", "একজন দাতা নম্বর দিয়েছেন"],
  donor_withdrew: ["A donor withdrew", "একজন দাতা সরে গেছেন"],
  request_updated: ["A request was updated", "অনুরোধ হালনাগাদ হয়েছে"],
  request_fulfilled: ["A request was fulfilled", "অনুরোধ পূরণ হয়েছে"],
  request_cancelled: ["A request was cancelled", "একটি অনুরোধ বাতিল হয়েছে"],
};
Deno.serve(async (req) => {
  const secret = Deno.env.get("HOOK_SECRET");
  if (!secret || req.headers.get("x-hook-secret") !== secret) return new Response("no", { status: 401 });
  const { record } = await req.json();
  if (record.silent) return new Response("quiet");
  const { data } = await db.from("push_subs").select("*").eq("user_id", record.user_id);
  await Promise.all((data ?? []).map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify({ body: TEXT[record.kind]?.[s.lang === "bn" ? 1 : 0], url: record.kind.startsWith("contact_") ? "donors.html" : "activity.html" }), { urgency: "high", TTL: 86400 }); // phones that are offline get it within a day
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await db.from("push_subs").delete().eq("endpoint", s.endpoint);
      else console.error("send-push failed", new URL(s.endpoint).host, code, (e as { body?: string }).body);
    }
  }));
  return new Response("ok");
});
