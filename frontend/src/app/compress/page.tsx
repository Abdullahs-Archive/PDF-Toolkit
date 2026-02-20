'use client';

import { useState } from 'react';
import { ToolLayout, ActionButton, SuccessBox, ErrorBox } from '@/components/ToolLayout';
import { FileDropzone } from '@/components/FileDropzone';

export default function CompressPage() {
  const [file, setFile] = useState<File | null>(null);
  const [level, setLevel] = useState<'low' | 'medium' | 'high'>('medium');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [stats, setStats] = useState<{ original: number; compressed: number; reduction: string } | null>(null);
  const [error, setError] = useState('');

  const handleFile = (files: File[]) => {
    setFile(files[0]);
    setSuccess(false);
    setError('');
    setStats(null);
  };

  const compress = async () => {
    if (!file) return;
    setLoading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('level', level);

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/pdf/compress`, {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Compression failed');
      }

      const originalSize = parseInt(res.headers.get('X-Original-Size') || '0');
      const compressedSize = parseInt(res.headers.get('X-Compressed-Size') || '0');
      const reduction = res.headers.get('X-Reduction-Percent') || '0';

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'compressed.pdf';
      a.click();
      URL.revokeObjectURL(url);

      setStats({ original: originalSize, compressed: compressedSize, reduction });
      setSuccess(true);

      fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/analytics/track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tool: 'compress', filesCount: 1, totalMB: (originalSize / 1024 / 1024).toFixed(2) }),
      }).catch(() => {});
    } catch (err: any) {
      setError(err.message || 'Compression failed. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setFile(null);
    setSuccess(false);
    setStats(null);
    setError('');
  };

  const levels = [
    { id: 'low', label: 'Light', desc: 'Minimal reduction, best quality' },
    { id: 'medium', label: 'Balanced', desc: 'Good reduction, good quality' },
    { id: 'high', label: 'Aggressive', desc: 'Max reduction, lower quality' },
  ] as const;

  return (
    <ToolLayout
      title="Compress PDF"
      description="Reduce your PDF file size using server-side processing. The file is uploaded, processed, and deleted within the hour."
      serverNote="File is sent to server for processing and auto-deleted within 60 minutes"
    >
      {!file ? (
        <FileDropzone onFiles={handleFile} />
      ) : (
        <div className="animate-fade-in space-y-6">
          <div className="flex items-center justify-between p-4 bg-white border border-ink-100 rounded-xl">
            <div className="flex items-center gap-3">
              <span className="text-xl">📄</span>
              <div>
                <p className="font-body text-sm font-medium text-ink-700">{file.name}</p>
                <p className="font-mono text-xs text-ink-400">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            </div>
            <button onClick={reset} className="font-mono text-xs text-ink-400 hover:text-rust underline">
              Change
            </button>
          </div>

          {/* Compression level */}
          <div>
            <p className="font-mono text-xs text-ink-500 uppercase tracking-wider mb-3">
              Compression level
            </p>
            <div className="grid grid-cols-3 gap-3">
              {levels.map((l) => (
                <button
                  key={l.id}
                  onClick={() => setLevel(l.id)}
                  className={`p-4 rounded-xl border-2 text-left transition-all
                    ${level === l.id
                      ? 'border-rust bg-orange-50'
                      : 'border-ink-100 bg-white hover:border-ink-300'
                    }`}
                >
                  <p className="font-display font-semibold text-ink-800">{l.label}</p>
                  <p className="font-body text-xs text-ink-400 mt-1">{l.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <ActionButton
            onClick={compress}
            loading={loading}
            label="Compress PDF →"
            loadingLabel="Uploading & compressing..."
          />

          {stats && success && (
            <div className="p-5 bg-sage/10 border border-sage/30 rounded-xl animate-slide-up">
              <p className="font-display text-lg font-semibold text-sage mb-3">Compressed!</p>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <p className="font-mono text-xs text-ink-400">Original</p>
                  <p className="font-display text-xl font-bold text-ink-700">
                    {(stats.original / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                <div>
                  <p className="font-mono text-xs text-ink-400">Compressed</p>
                  <p className="font-display text-xl font-bold text-sage">
                    {(stats.compressed / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                <div>
                  <p className="font-mono text-xs text-ink-400">Saved</p>
                  <p className="font-display text-xl font-bold text-rust">{stats.reduction}%</p>
                </div>
              </div>
              <button onClick={reset} className="mt-3 font-mono text-xs text-ink-400 hover:text-rust underline">
                Compress another
              </button>
            </div>
          )}
        </div>
      )}

      {error && <ErrorBox message={error} onDismiss={() => setError('')} />}
    </ToolLayout>
  );
}
