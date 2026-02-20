'use client';

import Link from 'next/link';

interface ToolLayoutProps {
  title: string;
  description: string;
  serverNote?: string;
  children: React.ReactNode;
}

export function ToolLayout({ title, description, serverNote, children }: ToolLayoutProps) {
  return (
    <main className="min-h-screen bg-paper">
      {/* Header */}
      <header className="border-b border-ink-100 px-8 py-5 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3 hover:opacity-70 transition-opacity">
          <span className="text-2xl">📄</span>
          <span className="font-display text-xl font-semibold text-ink-800 tracking-tight">
            Folio
          </span>
        </Link>
        <Link
          href="/"
          className="font-mono text-xs text-ink-400 hover:text-ink-700 transition-colors uppercase tracking-wider"
        >
          ← All tools
        </Link>
      </header>

      <div className="max-w-4xl mx-auto px-8 py-12">
        {/* Tool header */}
        <div className="mb-10 animate-slide-up">
          <h1 className="font-display text-4xl font-bold text-ink-900 mb-3">{title}</h1>
          <p className="font-body text-ink-500 text-lg leading-relaxed">{description}</p>
          {serverNote && (
            <div className="mt-3 inline-flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              <span className="text-amber-600">⚡</span>
              <span className="font-mono text-xs text-amber-700">{serverNote}</span>
            </div>
          )}
        </div>

        {children}
      </div>
    </main>
  );
}

// Shared action button
export function ActionButton({
  onClick,
  loading,
  disabled,
  label,
  loadingLabel = 'Processing...',
}: {
  onClick: () => void;
  loading: boolean;
  disabled?: boolean;
  label: string;
  loadingLabel?: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={loading || disabled}
      className={`
        w-full py-4 rounded-xl font-mono text-sm uppercase tracking-widest font-medium
        transition-all duration-200
        ${loading || disabled
          ? 'bg-ink-200 text-ink-400 cursor-not-allowed'
          : 'bg-ink-900 text-paper hover:bg-rust hover:scale-[1.01] active:scale-[0.99]'
        }
      `}
    >
      {loading ? (
        <span className="flex items-center justify-center gap-2">
          <span className="inline-block w-4 h-4 border-2 border-ink-400 border-t-paper rounded-full animate-spin" />
          {loadingLabel}
        </span>
      ) : (
        label
      )}
    </button>
  );
}

// Result success box
export function SuccessBox({ filename, onReset }: { filename: string; onReset: () => void }) {
  return (
    <div className="mt-6 p-5 bg-sage/10 border border-sage/30 rounded-xl flex items-center justify-between animate-slide-up">
      <div>
        <p className="font-display text-lg font-semibold text-sage">Done!</p>
        <p className="font-mono text-xs text-ink-500 mt-1">
          {filename} — your download should start automatically
        </p>
      </div>
      <button
        onClick={onReset}
        className="font-mono text-xs text-ink-400 hover:text-rust underline"
      >
        Process another
      </button>
    </div>
  );
}

// Error box
export function ErrorBox({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  return (
    <div className="mt-6 p-5 bg-red-50 border border-red-200 rounded-xl flex items-center justify-between">
      <p className="font-mono text-sm text-red-600">⚠ {message}</p>
      <button onClick={onDismiss} className="font-mono text-xs text-ink-400 hover:text-rust">
        ✕
      </button>
    </div>
  );
}
