'use client';

import { useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { ToolLayout, ActionButton, SuccessBox, ErrorBox } from '@/components/ToolLayout';
import { FileDropzone } from '@/components/FileDropzone';
import { PdfThumbnailGrid } from '@/components/PdfThumbnailGrid';

export default function SplitPage() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [rangeInput, setRangeInput] = useState('');
  const [selectedPages, setSelectedPages] = useState<number[]>([]);
  const [mode, setMode] = useState<'visual' | 'range'>('visual');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleFile = (files: File[]) => {
    setFile(files[0]);
    setSuccess(false);
    setError('');
    setSelectedPages([]);
    setRangeInput('');
  };

  const parseRange = (input: string, max: number): number[] => {
    const pages = new Set<number>();
    input.split(',').forEach((part) => {
      part = part.trim();
      if (part.includes('-')) {
        const [s, e] = part.split('-').map(Number);
        for (let i = s; i <= Math.min(e, max); i++) pages.add(i - 1);
      } else {
        const n = Number(part);
        if (n >= 1 && n <= max) pages.add(n - 1);
      }
    });
    return [...pages].sort((a, b) => a - b);
  };

  const split = async () => {
    if (!file) return;

    const indices = mode === 'visual'
      ? selectedPages.map((p) => p - 1)
      : parseRange(rangeInput, pageCount);

    if (indices.length === 0) return setError('No valid pages selected');

    setLoading(true);
    setError('');

    try {
      const bytes = await file.arrayBuffer();
      const srcDoc = await PDFDocument.load(bytes);
      const newDoc = await PDFDocument.create();
      const copied = await newDoc.copyPages(srcDoc, indices);
      copied.forEach((p) => newDoc.addPage(p));

      const outputBytes = await newDoc.save();
      const blob = new Blob([outputBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `split_${mode === 'range' ? rangeInput.replace(/,/g, '_') : selectedPages.join('_')}.pdf`;
      a.click();
      URL.revokeObjectURL(url);

      fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/analytics/track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tool: 'split', filesCount: 1 }),
      }).catch(() => {});

      setSuccess(true);
    } catch {
      setError('Failed to split PDF.');
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setFile(null);
    setSuccess(false);
    setError('');
    setSelectedPages([]);
  };

  const activeCount = mode === 'visual' ? selectedPages.length : parseRange(rangeInput, pageCount).length;

  return (
    <ToolLayout
      title="Split PDF"
      description="Extract specific pages by clicking thumbnails or entering page ranges. All processing happens in your browser."
    >
      {!file ? (
        <FileDropzone onFiles={handleFile} label="Drop your PDF" />
      ) : (
        <div className="animate-fade-in">
          {/* File info bar */}
          <div className="flex items-center justify-between p-4 bg-white border border-ink-100 rounded-xl mb-6">
            <div className="flex items-center gap-3">
              <span className="text-xl">📄</span>
              <div>
                <p className="font-body text-sm font-medium text-ink-700">{file.name}</p>
                <p className="font-mono text-xs text-ink-400">
                  {pageCount} pages · {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            </div>
            <button
              onClick={reset}
              className="font-mono text-xs text-ink-400 hover:text-rust underline"
            >
              Change file
            </button>
          </div>

          {/* Mode toggle */}
          <div className="flex gap-2 mb-6">
            {(['visual', 'range'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`px-4 py-2 rounded-lg font-mono text-xs uppercase tracking-wider transition-all
                  ${mode === m ? 'bg-ink-900 text-paper' : 'bg-cream text-ink-500 hover:bg-ink-100'}`}
              >
                {m === 'visual' ? '🖼 Visual pick' : '# Range input'}
              </button>
            ))}
          </div>

          {mode === 'visual' ? (
            <PdfThumbnailGrid
              file={file}
              selectable
              onSelectionChange={setSelectedPages}
              onPageCount={setPageCount}
            />
          ) : (
            <div>
              <PdfThumbnailGrid file={file} onPageCount={setPageCount} />
              <div className="mt-4">
                <label className="font-mono text-xs text-ink-500 uppercase tracking-wider block mb-2">
                  Page ranges (e.g. 1-3, 5, 7-9)
                </label>
                <input
                  type="text"
                  value={rangeInput}
                  onChange={(e) => setRangeInput(e.target.value)}
                  placeholder="1-3, 5, 7-9"
                  className="w-full border border-ink-200 rounded-lg px-4 py-3 font-mono text-sm text-ink-700 bg-white focus:outline-none focus:border-rust"
                />
              </div>
            </div>
          )}

          <div className="mt-6">
            <ActionButton
              onClick={split}
              loading={loading}
              disabled={activeCount === 0}
              label={activeCount > 0 ? `Extract ${activeCount} page${activeCount !== 1 ? 's' : ''} →` : 'Select pages first'}
            />
          </div>
        </div>
      )}

      {success && <SuccessBox filename="split.pdf" onReset={reset} />}
      {error && <ErrorBox message={error} onDismiss={() => setError('')} />}
    </ToolLayout>
  );
}
