import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "TwinMind Live Suggestions",
  description: "A live meeting copilot for transcription, suggestions, and follow-up chat.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
