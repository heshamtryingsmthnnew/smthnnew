import 'katex/dist/katex.min.css';
import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import './globals.css';

const geist = Geist({ subsets: ['latin'] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: 'Ergo.',
  description: 'The answer, and the proof.',
  openGraph: {
    title: 'Ergo.',
    description: 'The answer, and the proof.',
    // Placeholder — replace with a designed asset when the share-permalinks
    // brief builds public solve pages (see CLAUDE.md Open Items).
    images: ['/og-image.svg'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geist.className} antialiased`}>{children}</body>
    </html>
  );
}
