import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nearly Binding",
  description: "Basic legal document templates and pre-legal research. Not legal advice.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
