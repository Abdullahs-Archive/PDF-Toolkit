'use client';

import { useState } from 'react';
import { PDFDocument, degrees } from 'pdf-lib';
import { ToolLayout, ActionButton, SuccessBox, ErrorBox } from '@/components/ToolLayout';
import { FileDropzone } from '@/components/FileDropzone';
import { PdfThumbnailGrid } from '@/components/PdfThumbnailGrid';

export default function RotatePage() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [angle, setAngle] = useState<90 | 180 | 270>(90);
  const [targetMode, setTargetMode] = useState<'all' | 'selected'>('all');
  const [selectedPages, setSelectedPages] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleFile = (files: File[]) => {
    setFile(files[0]);
    setSuccess(false);
    setError('');
    setSelectedPages([]);
  };

  const rotate = async () => {
    if (!file) return;
    setLoading(true);
    setError('');

    try {
      const bytes = await file.arrayBuffer();
      const doc = await PDFDocument.load(bytes);

      const targetIndices =
        targetMode === 'all'
          ? Array.from({ length: pageCount }, (_, i) => i)
          : selectedPages.map((p) => p - 1);

      targetIndices.forEach((i) => {
        const page = doc.getPage(i);
        const current = page.getRotation().angle;
        page.setRotation(degrees((current + angle) % 360));
      });

      const outputBytes = await doc.save();
      const blob = new Blob([outputBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'rotated.pdf';
      a.click();
      URL.revokeObjectURL(url);

      fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/analytics/track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tool: 'rotate', filesCount: 1 }),
      }).catch(() => {});

      setSuccess(true);
    } catch {
      setError('Failed to rotate PDF.');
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

  return (
    <ToolLayout
      title="Rotate Pages"
      description="Fix page orientation — rotate all pages or select specific ones. Processed entirely in your browser."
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
                  {pageCount} pages · {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            </div>
            <button onClick={reset} className="font-mono text-xs text-ink-400 hover:text-rust underline">
              Change
            </button>
          </div>

          {/* Rotation angle */}
          <div>
            <p className="font-mono text-xs text-ink-500 uppercase tracking-wider mb-3">Rotation angle</p>
            <div className="flex gap-3">
              {([90, 180, 270] as const).map((a) => (
                <button
                  key={a}
                  onClick={() => setAngle(a)}
                  className={`flex-1 py-3 rounded-xl border-2 font-mono text-sm font-medium transition-all
                    ${angle === a ? 'border-rust bg-orange-50 text-rust' : 'border-ink-100 text-ink-500 hover:border-ink-300'}`}
                >
                  {a === 90 ? '↻' : a === 180 ? '↕' : '↺'} {a}°
                </button>
              ))}
            </div>
          </div>

          {/* Target pages */}
          <div>
            <p className="font-mono text-xs text-ink-500 uppercase tracking-wider mb-3">Apply to</p>
            <div className="flex gap-3 mb-4">
              {(['all', 'selected'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setTargetMode(m)}
                  className={`px-4 py-2 rounded-lg font-mono text-xs uppercase tracking-wider transition-all
                    ${targetMode === m ? 'bg-ink-900 text-paper' : 'bg-cream text-ink-500 hover:bg-ink-100'}`}
                >
                  {m === 'all' ? 'All pages' : 'Selected pages'}
                </button>
              ))}
            </div>

            {targetMode === 'selected' && (
              <PdfThumbnailGrid
                file={file}
                selectable
                onSelectionChange={setSelectedPages}
                onPageCount={setPageCount}
              />
            )}

            {targetMode === 'all' && (
              <PdfThumbnailGrid file={file} onPageCount={setPageCount} />
            )}
          </div>

          <ActionButton
            onClick={rotate}
            loading={loading}
            disabled={targetMode === 'selected' && selectedPages.length === 0}
            label={`Rotate ${targetMode === 'all' ? 'all' : selectedPages.length} page${targetMode === 'all' || selectedPages.length !== 1 ? 's' : ''} ${angle}° →`}
          />
        </div>
      )}

      {success && <SuccessBox filename="rotated.pdf" onReset={reset} />}
      {error && <ErrorBox message={error} onDismiss={() => setError('')} />}
    </ToolLayout>
  );
}
