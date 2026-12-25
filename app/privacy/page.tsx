import Link from "next/link";

// Who runs Alap and how to reach them
const OPERATOR = "Sadman Sayeb Aryan";
const CONTACT = "sadmansayebaryan@gmail.com";
const UPDATED = "25 December 2026";

export const metadata = { title: "Privacy policy · Alap" };

const sections: [string, string[]][] = [
  ["What we collect", [
    "Account: your email address, password (stored by our provider only in scrambled form), username, and anything you add: display name, status, profile photo and phone number. If you use a passkey, we keep its public key. Your fingerprint or face never leaves your device.",
    "Chats: messages, photos, videos, voice messages, files, polls, reactions, friends, blocks and groups.",
    "Activity: when you were last seen, delivery and read status, call records, your chat settings, feedback you send, and the address your browser gives us for notifications.",
  ]],
  ["Who can see it", [
    "Messages are not end-to-end encrypted. They travel over an encrypted connection, and the app lets only the people in a chat read them, but whoever runs Alap can technically access stored messages and files.",
    "People you chat with can see your profile, when you were last seen and whether you have read their messages. Someone who knows your phone number or username can use it to find you.",
    "Voice calls and direct file transfers connect two devices to each other, so the other person’s device can learn your IP address.",
    "We don’t sell your data, and Alap has no advertising or analytics trackers.",
  ]],
  ["Services we rely on", [
    "Supabase stores accounts, messages and files. GitHub Pages hosts the website. Google provides the fonts and a server that helps calls and file transfers connect. Your browser’s notification service (such as Apple or Google) delivers notifications, which can include the sender’s name and the start of the message. These services receive technical data such as your IP address, and may process data outside your country.",
  ]],
  ["Kept on your device", [
    "Your sign-in, settings, chat themes and recent call list are saved in your browser. Files sent directly are saved there and are not uploaded to our storage. Logging out removes those files and your sign-in, but some settings remain. Clearing your browser data removes the rest.",
  ]],
  ["View once and disappearing messages", [
    "A view-once message closes after a few seconds and its photo is then removed from storage, but the other person can still take a screenshot or a copy. A view-once photo that is never opened stays stored.",
    "Disappearing messages are deleted from chats after the time you choose. Their uploaded files may remain in storage for longer.",
  ]],
  ["How long we keep it, and your choices", [
    "We keep your data while your account exists. You can edit your profile, delete your own messages, block people and turn off notifications in the app. Deleting a message can’t remove copies someone else has saved.",
    "To get a copy of your data, correct it, or delete your account and its files, contact us.",
  ]],
  ["Changes", ["If this policy changes, we will update this page and its date."]],
];

export default function Privacy() {
  return <main className="mx-auto max-w-2xl px-4 py-8">
    <article className="space-y-6 rounded-3xl border p-6" style={{ background: "#111830", borderColor: "#27315a", color: "#eef1ff" }}>
      <Link href="/" className="text-sm underline">← Back to Alap</Link>
      <header><h1 className="text-3xl font-extrabold">Privacy policy</h1>
        <p className="mt-1 text-sm opacity-70">Last updated {UPDATED}. Alap is run by {OPERATOR}.</p></header>
      {sections.map(([title, text]) => <section key={title} className="space-y-2">
        <h2 className="text-lg font-bold accent">{title}</h2>{text.map(t => <p key={t} className="leading-relaxed">{t}</p>)}</section>)}
      <section className="space-y-2"><h2 className="text-lg font-bold accent">Contact</h2>
        <p>{CONTACT ? <>Email <a className="underline" href={"mailto:" + CONTACT}>{CONTACT}</a>, or use</> : "Use"} Help &amp; Feedback in your Profile.</p></section>
    </article>
  </main>;
}
