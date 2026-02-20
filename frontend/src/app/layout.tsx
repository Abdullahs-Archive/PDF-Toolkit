import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Folio — PDF Toolkit',
  description: 'Merge, split, compress, rotate, and convert PDFs. Free, fast, private. Your files never leave your device for most operations.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
