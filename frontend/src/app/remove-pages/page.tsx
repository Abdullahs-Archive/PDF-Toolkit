'use client';

import { useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { ToolLayout, ActionButton, SuccessBox, ErrorBox } from '@/components/ToolLayout';
import { FileDropzone } from '@/components/FileDropzone';
import { PdfThumbnailGrid } from '@/components/PdfThumbnailGrid';

export default function RemovePagesPage() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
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

  const removePages = async () => {
    if (!file || selectedPages.length === 0) return;
    if (selectedPages.length >= pageCount) return setError('Cannot remove all pages from a PDF');

    setLoading(true);
    setError('');

    try {
      const bytes = await file.arrayBuffer();
      const srcDoc = await PDFDocument.load(bytes);
      const toRemove = new Set(selectedPages.map((p) => p - 1));
      const keepIndices = Array.from({ length: pageCount }, (_, i) => i).filter(
        (i) => !toRemove.has(i)
      );

      const newDoc = await PDFDocument.create();
      const copiedPages = await newDoc.copyPages(srcDoc, keepIndices);
      copiedPages.forEach((p) => newDoc.addPage(p));

      const outputBytes = await newDoc.save();
      const blob = new Blob([outputBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'pages_removed.pdf';
      a.click();
      URL.revokeObjectURL(url);

      fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/analytics/track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tool: 'remove-pages', filesCount: 1 }),
      }).catch(() => {});

      setSuccess(true);
    } catch {
      setError('Failed to remove pages.');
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
      title="Remove Pages"
      description="Click to select pages to delete. Everything else stays. Processed entirely in your browser."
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

          {selectedPages.length > 0 && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="font-mono text-xs text-red-600">
                ⚠ {selectedPages.length} page{selectedPages.length !== 1 ? 's' : ''} selected for deletion —
                {' '}{pageCount - selectedPages.length} will remain
              </p>
            </div>
          )}

          <PdfThumbnailGrid
            file={file}
            selectable
            onSelectionChange={setSelectedPages}
            onPageCount={setPageCount}
          />

          <ActionButton
            onClick={removePages}
            loading={loading}
            disabled={selectedPages.length === 0}
            label={
              selectedPages.length > 0
                ? `Delete ${selectedPages.length} page${selectedPages.length !== 1 ? 's' : ''} →`
                : 'Click pages to mark for deletion'
            }
          />
        </div>
      )}

      {success && <SuccessBox filename="pages_removed.pdf" onReset={reset} />}
      {error && <ErrorBox message={error} onDismiss={() => setError('')} />}
    </ToolLayout>
  );
}
