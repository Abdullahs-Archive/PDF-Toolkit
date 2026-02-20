'use client';

import { useState } from 'react';
import { ToolLayout, ActionButton, SuccessBox, ErrorBox } from '@/components/ToolLayout';
import { FileDropzone } from '@/components/FileDropzone';

export default function WatermarkPage() {
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState('CONFIDENTIAL');
  const [opacity, setOpacity] = useState(0.15);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const presets = ['CONFIDENTIAL', 'DRAFT', 'COPY', 'INTERNAL', 'DO NOT DISTRIBUTE'];

  const handleFile = (files: File[]) => {
    setFile(files[0]);
    setSuccess(false);
    setError('');
  };

  const watermark = async () => {
    if (!file || !text.trim()) return;
    setLoading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('text', text.trim());
      formData.append('opacity', opacity.toString());

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/protect/watermark`, {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Watermarking failed');
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'watermarked.pdf';
      a.click();
      URL.revokeObjectURL(url);

      fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/analytics/track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tool: 'watermark', filesCount: 1 }),
      }).catch(() => {});

      setSuccess(true);
    } catch (err: any) {
      setError(err.message || 'Watermarking failed.');
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setFile(null);
    setSuccess(false);
    setError('');
  };

  return (
    <ToolLayout
      title="Add Watermark"
      description="Stamp diagonal text watermarks across every page of your PDF."
      serverNote="File is processed server-side and auto-deleted within 60 minutes"
    >
      {!file ? (
        <FileDropzone onFiles={handleFile} />
      ) : (
        <div className="animate-fade-in space-y-6">
          <div className="flex items-center justify-between p-4 bg-white border border-ink-100 rounded-xl">
            <div className="flex items-center gap-3">
              <span className="text-xl">📄</span>
              <p className="font-body text-sm font-medium text-ink-700">{file.name}</p>
            </div>
            <button onClick={reset} className="font-mono text-xs text-ink-400 hover:text-rust underline">
              Change
            </button>
          </div>

          {/* Watermark text */}
          <div>
            <p className="font-mono text-xs text-ink-500 uppercase tracking-wider mb-2">
              Watermark text
            </p>
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value.toUpperCase())}
              maxLength={30}
              className="w-full border border-ink-200 rounded-lg px-4 py-3 font-mono text-sm text-ink-700 bg-white focus:outline-none focus:border-rust uppercase"
            />
            <div className="flex gap-2 mt-2 flex-wrap">
              {presets.map((p) => (
                <button
                  key={p}
                  onClick={() => setText(p)}
                  className={`px-3 py-1 rounded-full font-mono text-xs border transition-all
                    ${text === p ? 'bg-ink-900 text-paper border-ink-900' : 'border-ink-200 text-ink-500 hover:border-ink-400'}`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Opacity slider */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="font-mono text-xs text-ink-500 uppercase tracking-wider">Opacity</p>
              <span className="font-mono text-xs text-ink-400">{Math.round(opacity * 100)}%</span>
            </div>
            <input
              type="range"
              min="0.05"
              max="0.5"
              step="0.05"
              value={opacity}
              onChange={(e) => setOpacity(parseFloat(e.target.value))}
              className="w-full accent-rust"
            />
            <div className="flex justify-between font-mono text-[10px] text-ink-300 mt-1">
              <span>Subtle</span>
              <span>Bold</span>
            </div>
          </div>

          {/* Preview of watermark text */}
          <div className="relative h-32 bg-white border border-ink-100 rounded-xl overflow-hidden flex items-center justify-center">
            <span className="font-mono text-xs text-ink-300 absolute top-2 left-3">Preview</span>
            <p
              className="font-display text-3xl font-bold text-ink-700 select-none rotate-[-30deg]"
              style={{ opacity }}
            >
              {text || 'YOUR TEXT'}
            </p>
          </div>

          <ActionButton
            onClick={watermark}
            loading={loading}
            disabled={!text.trim()}
            label="Apply Watermark →"
            loadingLabel="Processing..."
          />
        </div>
      )}

      {success && <SuccessBox filename="watermarked.pdf" onReset={reset} />}
      {error && <ErrorBox message={error} onDismiss={() => setError('')} />}
    </ToolLayout>
  );
}
