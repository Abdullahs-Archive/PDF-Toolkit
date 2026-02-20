'use client';

import { useState, useCallback } from 'react';
import { PDFDocument } from 'pdf-lib';
import { ToolLayout, ActionButton, SuccessBox, ErrorBox } from '@/components/ToolLayout';
import { FileDropzone } from '@/components/FileDropzone';

interface QueuedFile {
  file: File;
  id: string;
}

export default function MergePage() {
  const [files, setFiles] = useState<QueuedFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const addFiles = useCallback((newFiles: File[]) => {
    const queued = newFiles.map((f) => ({ file: f, id: crypto.randomUUID() }));
    setFiles((prev) => [...prev, ...queued]);
    setSuccess(false);
    setError('');
  }, []);

  const removeFile = (id: string) => setFiles((prev) => prev.filter((f) => f.id !== id));

  const moveUp = (i: number) => {
    if (i === 0) return;
    setFiles((prev) => {
      const arr = [...prev];
      [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
      return arr;
    });
  };

  const moveDown = (i: number) => {
    setFiles((prev) => {
      if (i >= prev.length - 1) return prev;
      const arr = [...prev];
      [arr[i], arr[i + 1]] = [arr[i + 1], arr[i]];
      return arr;
    });
  };

  const merge = async () => {
    if (files.length < 2) return setError('Add at least 2 PDFs to merge');
    setLoading(true);
    setError('');

    try {
      const merged = await PDFDocument.create();

      for (const { file } of files) {
        const bytes = await file.arrayBuffer();
        const doc = await PDFDocument.load(bytes);
        const pages = await merged.copyPages(doc, doc.getPageIndices());
        pages.forEach((p) => merged.addPage(p));
      }

      const outputBytes = await merged.save();
      const blob = new Blob([outputBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'merged.pdf';
      a.click();
      URL.revokeObjectURL(url);

      // Track usage
      fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/analytics/track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tool: 'merge', filesCount: files.length }),
      }).catch(() => {});

      setSuccess(true);
    } catch (err) {
      setError('Failed to merge PDFs. Make sure all files are valid PDFs.');
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setFiles([]);
    setSuccess(false);
    setError('');
  };

  return (
    <ToolLayout
      title="Merge PDFs"
      description="Combine multiple PDF files into one. Drag to reorder before merging. Processed entirely in your browser — nothing is uploaded."
    >
      <FileDropzone
        onFiles={addFiles}
        multiple={true}
        label="Drop PDFs here"
        sublabel="Add as many as you need, then reorder below"
      />

      {files.length > 0 && (
        <div className="mt-6 space-y-2 animate-fade-in">
          <div className="flex items-center justify-between mb-3">
            <p className="font-mono text-xs text-ink-400 uppercase tracking-wider">
              {files.length} file{files.length !== 1 ? 's' : ''} — drag to reorder
            </p>
            <button
              onClick={() => setFiles([])}
              className="font-mono text-xs text-ink-400 hover:text-rust underline"
            >
              Clear all
            </button>
          </div>

          {files.map(({ file, id }, i) => (
            <div
              key={id}
              className="flex items-center gap-3 p-3 bg-white border border-ink-100 rounded-lg hover:border-ink-300 transition-colors"
            >
              <span className="font-mono text-sm text-ink-300 w-6 text-center">{i + 1}</span>
              <span className="text-xl">📄</span>
              <div className="flex-1 min-w-0">
                <p className="font-body text-sm text-ink-700 truncate">{file.name}</p>
                <p className="font-mono text-xs text-ink-400">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => moveUp(i)}
                  disabled={i === 0}
                  className="p-1 text-ink-400 hover:text-ink-700 disabled:opacity-30"
                >
                  ↑
                </button>
                <button
                  onClick={() => moveDown(i)}
                  disabled={i === files.length - 1}
                  className="p-1 text-ink-400 hover:text-ink-700 disabled:opacity-30"
                >
                  ↓
                </button>
                <button
                  onClick={() => removeFile(id)}
                  className="ml-2 p-1 text-ink-300 hover:text-rust transition-colors"
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-6">
        <ActionButton
          onClick={merge}
          loading={loading}
          disabled={files.length < 2}
          label={`Merge ${files.length} PDFs →`}
          loadingLabel="Merging in browser..."
        />
      </div>

      {success && <SuccessBox filename="merged.pdf" onReset={reset} />}
      {error && <ErrorBox message={error} onDismiss={() => setError('')} />}
    </ToolLayout>
  );
}
