import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Orbit",
  description: "Your personal productivity hub",
  icons: { icon: "/favicon.png" },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
