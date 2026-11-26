import type { Metadata } from 'next';
import './globals.css';
import { LanguageProvider } from '@/locales';

export const metadata: Metadata = {
  title: 'Easy Learn Club — Speaking Club & Management Platform',
  description: 'Premier English Speaking Club in Uzbekistan. Daily conversations, debates, public speaking, and fluency development.',
  icons: {
    icon: '/logo.jpg',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="uz" className="scroll-smooth">
      <head>
        <link rel="icon" href="/logo.jpg" />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5" />
      </head>
      <body className="min-h-screen flex flex-col antialiased selection:bg-burgundy selection:text-ivory">
        <LanguageProvider>
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
