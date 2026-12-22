import "./globals.css";
import Bg from "./Bg";
export const metadata = { title: "Nova Chat", description: "Communication, Reimagined." };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><Bg />{children}</body></html>;
}
