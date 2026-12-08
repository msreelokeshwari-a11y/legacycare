import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/components/AuthContext';
import Navbar from '@/components/Navbar';
import AuthModal from '@/components/AuthModal';

export const metadata: Metadata = {
  title: 'LegacyCare — Dignified End-of-Life & Funeral Planning',
  description:
    'A calm, compassionate platform to document advance funeral wishes, coordinate trusted service providers, and guide loved ones with clarity.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#FAF8F4] text-[#2B3540]">
        <AuthProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <footer className="border-t border-[#E4DED3] bg-[#F3EFE6]/70 py-6 text-center text-xs text-slate-500 no-print">
            <div className="mx-auto max-w-7xl px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
              <p>
                <span className="font-semibold text-slate-700">LegacyCare</span>{' '}
                — Dignified End-of-Life &amp; Funeral Planning Platform
              </p>
              <p>
                Built with warmth, cultural respect &amp; transparent coordination.
              </p>
            </div>
          </footer>
          <AuthModal />
        </AuthProvider>
      </body>
    </html>
  );
}
