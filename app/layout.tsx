import "./globals.css";
export const metadata = { title: "Alap", description: "Communication, Reimagined.", manifest: "/Alap/manifest.json" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
