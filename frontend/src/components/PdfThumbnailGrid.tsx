'use client';

import { useEffect, useRef, useState } from 'react';

interface PageThumbnail {
  pageNum: number;
  selected: boolean;
}

interface PdfThumbnailGridProps {
  file: File;
  selectable?: boolean;
  onSelectionChange?: (selectedPages: number[]) => void;
  onPageCount?: (count: number) => void;
}

export function PdfThumbnailGrid({
  file,
  selectable = false,
  onSelectionChange,
  onPageCount,
}: PdfThumbnailGridProps) {
  const [thumbnails, setThumbnails] = useState<PageThumbnail[]>([]);
  const [loading, setLoading] = useState(true);
  const [canvases, setCanvases] = useState<Record<number, string>>({});
  const loadedRef = useRef(false);

  useEffect(() => {
    if (loadedRef.current) return;
    loadedRef.current = true;

    const renderThumbnails = async () => {
      try {
        // Dynamically import pdfjs to avoid SSR issues
        const pdfjsLib = await import('pdfjs-dist');
        pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        const numPages = pdf.numPages;

        onPageCount?.(numPages);
        setThumbnails(Array.from({ length: numPages }, (_, i) => ({ pageNum: i + 1, selected: false })));

        const newCanvases: Record<number, string> = {};
        for (let i = 1; i <= numPages; i++) {
          const page = await pdf.getPage(i);
          const viewport = page.getViewport({ scale: 0.3 });
          const canvas = document.createElement('canvas');
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          const ctx = canvas.getContext('2d')!;
          await page.render({ canvasContext: ctx, viewport }).promise;
          newCanvases[i] = canvas.toDataURL('image/jpeg', 0.7);
          setCanvases((prev) => ({ ...prev, [i]: newCanvases[i] }));
        }
        setLoading(false);
      } catch (err) {
        console.error('Thumbnail render error:', err);
        setLoading(false);
      }
    };

    renderThumbnails();
  }, [file]);

  const toggleSelect = (pageNum: number) => {
    if (!selectable) return;
    const updated = thumbnails.map((t) =>
      t.pageNum === pageNum ? { ...t, selected: !t.selected } : t
    );
    setThumbnails(updated);
    onSelectionChange?.(updated.filter((t) => t.selected).map((t) => t.pageNum));
  };

  const selectAll = () => {
    const updated = thumbnails.map((t) => ({ ...t, selected: true }));
    setThumbnails(updated);
    onSelectionChange?.(updated.map((t) => t.pageNum));
  };

  const deselectAll = () => {
    const updated = thumbnails.map((t) => ({ ...t, selected: false }));
    setThumbnails(updated);
    onSelectionChange?.([]);
  };

  if (loading) {
    return (
      <div className="grid grid-cols-4 md:grid-cols-6 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="aspect-[3/4] bg-ink-100 rounded-lg animate-pulse-soft" />
        ))}
      </div>
    );
  }

  return (
    <div>
      {selectable && thumbnails.length > 0 && (
        <div className="flex gap-3 mb-3">
          <button
            onClick={selectAll}
            className="font-mono text-xs text-ink-500 hover:text-rust underline"
          >
            Select all
          </button>
          <button
            onClick={deselectAll}
            className="font-mono text-xs text-ink-500 hover:text-rust underline"
          >
            Deselect all
          </button>
        </div>
      )}
      <div className="thumbnail-grid">
        {thumbnails.map((thumb) => (
          <div
            key={thumb.pageNum}
            className={`thumbnail-card ${selectable ? 'cursor-pointer' : ''} ${
              thumb.selected ? 'selected' : ''
            }`}
            onClick={() => toggleSelect(thumb.pageNum)}
          >
            {canvases[thumb.pageNum] ? (
              <img
                src={canvases[thumb.pageNum]}
                alt={`Page ${thumb.pageNum}`}
                className="w-full block"
              />
            ) : (
              <div className="aspect-[3/4] bg-ink-50 flex items-center justify-center">
                <span className="font-mono text-xs text-ink-300">...</span>
              </div>
            )}
            <div
              className={`absolute bottom-0 left-0 right-0 text-center py-1 font-mono text-[10px] 
                ${thumb.selected ? 'bg-rust text-white' : 'bg-black/40 text-white'}`}
            >
              {thumb.selected ? '✓ ' : ''}p.{thumb.pageNum}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
