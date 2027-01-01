import "./globals.css";
import "./alap.css";
import "./redesign.css";
import "./aurora.css";
import "./premium.css";
import Bg from "./Bg";
import Mobile from "./Mobile";
import Splash from "./Splash";
import Toaster from "./Toast";
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" as const, themeColor: "#0d0d12", interactiveWidget: "resizes-content" as const };
export const metadata = { title: "Alap", description: "Communication, Reimagined.", manifest: "/Alap/manifest.json", appleWebApp: { capable: true, title: "Alap", statusBarStyle: "black" as const }, icons: { icon: "/Alap/icon-192.png", apple: "/Alap/apple-touch-icon.png" } };
export default function Layout({ children }: { children: React.ReactNode }) {
  // set light or dark before first paint so the page does not flash
  const boot = `(function(){var m;try{m=localStorage.getItem("mode")}catch(e){}document.documentElement.dataset.mode=m==="light"||m==="dark"?m:matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"})()`;
  return <html lang="en" suppressHydrationWarning><body><script dangerouslySetInnerHTML={{ __html: boot }} /><Splash /><Bg /><Mobile />{children}<Toaster /></body></html>;
}
