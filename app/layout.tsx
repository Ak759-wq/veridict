import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import Shell from "@/components/Shell";
import { analyze } from "@/lib/engine";
import { sample } from "@/lib/demo";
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
        <Shell initial={await analyze(sample)}>{children}</Shell>
      </body>
    </html>
  );
}
