'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

const tools = [
  {
    id: 'merge',
    label: 'Merge',
    description: 'Combine multiple PDFs into one document',
    icon: '⊕',
    color: 'rust',
    href: '/merge',
    server: false,
  },
  {
    id: 'split',
    label: 'Split',
    description: 'Extract specific pages or ranges',
    icon: '⊘',
    color: 'sage',
    href: '/split',
    server: false,
  },
  {
    id: 'compress',
    label: 'Compress',
    description: 'Reduce file size with server-side Ghostscript',
    icon: '◎',
    color: 'ink',
    href: '/compress',
    server: true,
  },
  {
    id: 'rotate',
    label: 'Rotate',
    description: 'Fix orientation of any page or all pages',
    icon: '↻',
    color: 'rust',
    href: '/rotate',
    server: false,
  },
  {
    id: 'remove',
    label: 'Remove Pages',
    description: 'Delete unwanted pages from a PDF',
    icon: '⊖',
    color: 'sage',
    href: '/remove-pages',
    server: false,
  },
  {
    id: 'images-to-pdf',
    label: 'Images → PDF',
    description: 'Convert JPG/PNG images into a single PDF',
    icon: '⬡',
    color: 'ink',
    href: '/images-to-pdf',
    server: true,
  },
  {
    id: 'watermark',
    label: 'Watermark',
    description: 'Stamp text watermarks across all pages',
    icon: '◈',
    color: 'rust',
    href: '/watermark',
    server: true,
  },
];

export default function HomePage() {
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/analytics/stats`)
      .then((r) => r.json())
      .then(setStats)
      .catch(() => {});
  }, []);

  return (
    <main className="min-h-screen bg-paper">
      {/* Header */}
      <header className="border-b border-ink-100 px-8 py-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl">📄</span>
          <span className="font-display text-xl font-semibold text-ink-800 tracking-tight">
            Folio
          </span>
        </div>
        <nav className="flex items-center gap-6 text-sm text-ink-500 font-body">
          <a href="https://github.com" className="hover:text-ink-800 transition-colors">
            GitHub
          </a>
          <span className="text-ink-300">|</span>
          <span className="text-sage font-medium">● All files private</span>
        </nav>
      </header>

      {/* Hero */}
      <section className="max-w-4xl mx-auto px-8 pt-20 pb-16 text-center animate-slide-up">
        <p className="font-mono text-xs text-rust tracking-widest uppercase mb-4">
          Free · Fast · Private
        </p>
        <h1 className="font-display text-5xl md:text-6xl font-bold text-ink-900 leading-tight mb-6">
          Every PDF tool
          <br />
          <em className="font-normal text-ink-400">you actually need.</em>
        </h1>
        <p className="font-body text-lg text-ink-500 max-w-2xl mx-auto leading-relaxed">
          Merge, split, compress, rotate, watermark — no signup, no ads. Client-side operations
          never upload your files. Server operations auto-delete within 1 hour.
        </p>

        {/* Live stats */}
        {stats && (
          <div className="mt-8 flex justify-center gap-8">
            {[
              { label: 'Files processed', value: stats.totalFilesProcessed.toLocaleString() },
              { label: 'MB handled', value: `${stats.totalMBProcessed.toLocaleString()} MB` },
              { label: 'Most used', value: stats.mostUsedTool || '—' },
            ].map((s) => (
              <div key={s.label} className="text-center">
                <div className="font-display text-2xl font-bold text-ink-800">{s.value}</div>
                <div className="font-mono text-xs text-ink-400 uppercase tracking-wider">
                  {s.label}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Tool Grid */}
      <section className="max-w-5xl mx-auto px-8 pb-24">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tools.map((tool, i) => (
            <Link
              key={tool.id}
              href={tool.href}
              className="group block p-6 rounded-xl border border-ink-100 bg-white hover:border-ink-300 hover:shadow-lg transition-all duration-200 animate-fade-in"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <div className="flex items-start justify-between mb-4">
                <span className="text-3xl">{tool.icon}</span>
                {tool.server && (
                  <span className="font-mono text-[10px] text-ink-400 bg-ink-50 px-2 py-1 rounded tracking-wider uppercase">
                    Server
                  </span>
                )}
              </div>
              <h2 className="font-display text-xl font-semibold text-ink-800 mb-2">
                {tool.label}
              </h2>
              <p className="font-body text-sm text-ink-400 leading-relaxed">
                {tool.description}
              </p>
              <div className="mt-4 flex items-center gap-1 text-rust font-mono text-xs opacity-0 group-hover:opacity-100 transition-opacity">
                Open tool →
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Privacy note */}
      <footer className="border-t border-ink-100 px-8 py-6 text-center">
        <p className="font-body text-sm text-ink-400">
          Client-side tools (Merge, Split, Rotate, Remove) process files entirely in your browser.
          <br />
          Server-side tools (Compress, Images→PDF, Watermark) use temporary storage deleted within 1 hour.
        </p>
        <p className="font-mono text-xs text-ink-300 mt-2">
          Folio — Built with pdf-lib, pdf.js, Next.js
        </p>
      </footer>
    </main>
  );
}
