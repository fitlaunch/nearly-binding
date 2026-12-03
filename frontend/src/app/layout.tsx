import type { Metadata } from "next";
import { Inter, Source_Serif_4 } from "next/font/google";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

// Downloaded at build time and served from this site: browsers never contact Google.
const inter = Inter({ subsets: ["latin"], variable: "--nb-font-ui", display: "swap" });
const sourceSerif = Source_Serif_4({ subsets: ["latin"], variable: "--nb-font-doc", display: "swap" });

export const metadata: Metadata = {
  title: "Nearly Binding",
  description: "Basic legal document templates and pre-legal research. Not legal advice.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${sourceSerif.variable}`}>
      <body>
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
