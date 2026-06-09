import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PaperLadder — AI Research Paper Explainer",
  description: "Understand any research paper at your Pexcera tier level",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
