import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Topbar } from "@/components/layout/topbar";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SoloPR — Interpretação de análise de solo",
  description:
    "Interpretação de análise de solo com base em referências técnicas e limitações práticas",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" className={`${inter.variable}`}>
      <body className="min-h-dvh bg-background text-foreground antialiased flex flex-col">
        <Topbar />
        {children}
      </body>
    </html>
  );
}
