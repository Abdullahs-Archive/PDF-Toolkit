'use client';

import { useState, useCallback } from 'react';
import { ToolLayout, ActionButton, SuccessBox, ErrorBox } from '@/components/ToolLayout';
import { FileDropzone } from '@/components/FileDropzone';

interface ImageFile {
  file: File;
  id: string;
  preview: string;
}

export default function ImagesToPdfPage() {
  const [images, setImages] = useState<ImageFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const addImages = useCallback((files: File[]) => {
    const newImages = files.map((file) => ({
      file,
      id: crypto.randomUUID(),
      preview: URL.createObjectURL(file),
    }));
    setImages((prev) => [...prev, ...newImages]);
    setSuccess(false);
    setError('');
  }, []);

  const remove = (id: string) => {
    setImages((prev) => {
      const img = prev.find((i) => i.id === id);
      if (img) URL.revokeObjectURL(img.preview);
      return prev.filter((i) => i.id !== id);
    });
  };

  const moveUp = (i: number) => {
    if (i === 0) return;
    setImages((prev) => {
      const arr = [...prev];
      [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
      return arr;
    });
  };

  const convert = async () => {
    if (images.length === 0) return;
    setLoading(true);
    setError('');

    try {
      const formData = new FormData();
      images.forEach(({ file }) => formData.append('images', file));

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/convert/images-to-pdf`, {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Conversion failed');
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'images_to_pdf.pdf';
      a.click();
      URL.revokeObjectURL(url);

      fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/analytics/track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tool: 'images-to-pdf', filesCount: images.length }),
      }).catch(() => {});

      setSuccess(true);
    } catch (err: any) {
      setError(err.message || 'Conversion failed.');
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    images.forEach((i) => URL.revokeObjectURL(i.preview));
    setImages([]);
    setSuccess(false);
    setError('');
  };

  return (
    <ToolLayout
      title="Images → PDF"
      description="Convert JPG/PNG images into a single PDF. Reorder images before converting."
      serverNote="Images are sent to server for conversion and auto-deleted within 60 minutes"
    >
      <FileDropzone
        onFiles={addImages}
        accept={{ 'image/jpeg': ['.jpg', '.jpeg'], 'image/png': ['.png'], 'image/webp': ['.webp'] }}
        multiple
        label="Drop images here"
        sublabel="JPG, PNG, WebP — add as many as you need"
      />

      {images.length > 0 && (
        <div className="mt-6 animate-fade-in">
          <div className="flex items-center justify-between mb-3">
            <p className="font-mono text-xs text-ink-400 uppercase tracking-wider">
              {images.length} image{images.length !== 1 ? 's' : ''} — reorder to set page order
            </p>
            <button onClick={reset} className="font-mono text-xs text-ink-400 hover:text-rust underline">
              Clear all
            </button>
          </div>

          <div className="grid grid-cols-3 md:grid-cols-4 gap-3">
            {images.map(({ id, file, preview }, i) => (
              <div key={id} className="relative group">
                <img
                  src={preview}
                  alt={file.name}
                  className="w-full aspect-square object-cover rounded-lg border-2 border-ink-100"
                />
                <div className="absolute top-1 left-1 bg-ink-900/70 text-paper font-mono text-[10px] px-1.5 py-0.5 rounded">
                  {i + 1}
                </div>
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center gap-2">
                  <button
                    onClick={() => moveUp(i)}
                    disabled={i === 0}
                    className="p-1 bg-white/80 rounded text-ink-700 disabled:opacity-30 text-sm"
                  >
                    ↑
                  </button>
                  <button
                    onClick={() => remove(id)}
                    className="p-1 bg-rust/90 rounded text-white text-sm"
                  >
                    ✕
                  </button>
                </div>
                <p className="font-mono text-[10px] text-ink-400 truncate mt-1 px-0.5">
                  {file.name}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-6">
            <ActionButton
              onClick={convert}
              loading={loading}
              label={`Convert ${images.length} image${images.length !== 1 ? 's' : ''} to PDF →`}
              loadingLabel="Uploading & converting..."
            />
          </div>
        </div>
      )}

      {success && <SuccessBox filename="images_to_pdf.pdf" onReset={reset} />}
      {error && <ErrorBox message={error} onDismiss={() => setError('')} />}
    </ToolLayout>
  );
}
