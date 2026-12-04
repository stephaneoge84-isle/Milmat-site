import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MILMAT OS",
  description: "L'environnement de travail intégré de MILMAT Formation & Conseil.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
