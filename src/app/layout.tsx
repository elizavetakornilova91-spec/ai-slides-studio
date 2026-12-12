import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-sans',
});

export const metadata: Metadata = {
  title: 'AI Slides Studio — Умная генерация презентаций',
  description: 'Веб-сервис для создания презентаций с помощью AI без нейрослопа',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" className={inter.variable}>
      <body className="min-h-screen antialiased selection:bg-blue-500/20 selection:text-blue-600">
        {children}
      </body>
    </html>
  );
}
