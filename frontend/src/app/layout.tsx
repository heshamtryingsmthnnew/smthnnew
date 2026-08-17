import 'katex/dist/katex.min.css';
import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import './globals.css';

const geist = Geist({ subsets: ['latin'] });

// Title/description/OG below match BRIEF_LANDING_PAGE.md's META section (the
// public landing page and the solve surface share this one route, decided
// client-side by session state — see LandingPage/Home in page.tsx — so
// metadata is set once for the route rather than conditionally per visitor).
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: 'Ergo — The answer, and the proof.',
  description: 'Ergo solves the problem — then proves the result. The answer verified deterministically or confirmed by an independent CAS, and the verification state always on the record.',
  openGraph: {
    title: 'Ergo — The answer, and the proof.',
    description: 'Ergo solves the problem — then proves the result. The answer verified deterministically or confirmed by an independent CAS, and the verification state always on the record.',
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
