import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Connect.dev — meaningful connections, built around events",
  description: "Meet the right people at every event. Discover people, find shared interests and build lasting professional connections."
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
