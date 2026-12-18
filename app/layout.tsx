import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "./globals.css";
import "./design.css";
import Shell from "@/components/Shell";
import { sampleReport } from "@/lib/engine";

export const metadata = {
  title: "VERIDICT — Decision intelligence",
  description: "Check campus placement eligibility against source records.",
};
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={GeistSans.variable + " " + GeistMono.variable}>
      <body>
        <Shell initial={sampleReport()}>{children}</Shell>
      </body>
    </html>
  );
}
