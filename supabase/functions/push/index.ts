import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
const env = (k: string) => Deno.env.get(k)!;
Deno.serve(async req => {
  if (!env("PUSH_SECRET") || req.headers.get("x-push-secret") !== env("PUSH_SECRET")) return new Response("no", { status: 401 });
  const { record: m, old_record: before, table, type } = await req.json();
  const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));
  webpush.setVapidDetails(env("VAPID_SUBJECT"), env("VAPID_PUBLIC_KEY"), env("VAPID_PRIVATE_KEY"));
  if (table === "calls") {
    const missed = type === "UPDATE" && before?.status === "ringing" && m.status === "ended";
    if (type !== "INSERT" && !missed) return new Response("ok");
    const { data: from } = await db.from("profiles").select("username,display_name").eq("id", m.caller).single();
    const { data: to } = await db.from("push_subs").select("endpoint,sub").eq("user_id", m.callee);
    const call = JSON.stringify({ title: from?.display_name || from?.username || "Alap", body: missed ? "Missed voice call" : "📞 Incoming voice call. Tap to answer", tag: "call:" + m.id, ring: !missed });
    await Promise.all((to ?? []).map(s => webpush.sendNotification(s.sub, call, { TTL: missed ? 86400 : 45, urgency: "high" }).catch(async e => {
      if (e.statusCode === 404 || e.statusCode === 410) await db.from("push_subs").delete().eq("endpoint", s.endpoint);
    })));
    return new Response("ok");
  }
  const [who, members, blocks] = await Promise.all([
    db.from("profiles").select("username,display_name").eq("id", m.sender_id).single(),
    db.from("members").select("user_id").eq("conversation_id", m.conversation_id).neq("user_id", m.sender_id),
    db.from("friends").select("user_id,friend_id").eq("status", "blocked").or(`user_id.eq.${m.sender_id},friend_id.eq.${m.sender_id}`)]);
  const blocked = new Set(blocks.data?.flatMap(b => [b.user_id, b.friend_id]));
  const quiet = await db.from("chat_prefs").select("user_id").eq("conversation_id", m.conversation_id).eq("muted", true);
  const muted = new Set(quiet.data?.map(x => x.user_id));
  const ids = (members.data ?? []).map(x => x.user_id).filter(id => !blocked.has(id) && !muted.has(id));
  const { data: subs } = await db.from("push_subs").select("endpoint,sub").in("user_id", ids);
  const note = JSON.stringify({ title: who.data?.display_name || who.data?.username || "Alap", body: (m.body || m.file_name || "New message").slice(0, 140), chat: m.conversation_id });
  await Promise.all((subs ?? []).map(s => webpush.sendNotification(s.sub, note).catch(async e => {
    if (e.statusCode === 404 || e.statusCode === 410) await db.from("push_subs").delete().eq("endpoint", s.endpoint);
  })));
  return new Response("ok");
});
