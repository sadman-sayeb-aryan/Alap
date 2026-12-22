import "./globals.css";
import Bg from "./Bg";
export const metadata = { title: "Alap", description: "Communication, Reimagined.", manifest: "/Alap/manifest.json" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><Bg />{children}</body></html>;
}
