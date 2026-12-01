import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AccountImportDialog } from "@/components/account-import/account-import-dialog";
import { AnonymousSessionBootstrap } from "@/components/auth/session/anonymous-session-bootstrap";
import { HistoryDrawerProvider } from "@/components/history/drawer/history-drawer-provider";
import { Topbar } from "@/components/layout/topbar";
import { ptBR } from "@/i18n/pt-BR";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: `${ptBR.common.appName} — ${ptBR.common.appTagline}`,
  description:
    ptBR.common.appDescription,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" className={`${inter.variable}`}>
      <body className="min-h-dvh bg-background text-foreground antialiased flex flex-col">
        <HistoryDrawerProvider>
          <Topbar />
          {children}
        </HistoryDrawerProvider>
        <AnonymousSessionBootstrap />
        <AccountImportDialog />
      </body>
    </html>
  );
}
