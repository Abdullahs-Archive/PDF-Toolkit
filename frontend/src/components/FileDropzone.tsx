'use client';

import { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';

interface FileDropzoneProps {
  onFiles: (files: File[]) => void;
  accept?: Record<string, string[]>;
  multiple?: boolean;
  label?: string;
  sublabel?: string;
  disabled?: boolean;
}

export function FileDropzone({
  onFiles,
  accept = { 'application/pdf': ['.pdf'] },
  multiple = false,
  label = 'Drop your PDF here',
  sublabel = 'or click to browse — max 100MB',
  disabled = false,
}: FileDropzoneProps) {
  const onDrop = useCallback(
    (accepted: File[]) => {
      if (accepted.length) onFiles(accepted);
    },
    [onFiles]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept,
    multiple,
    disabled,
  });

  return (
    <div
      {...getRootProps()}
      className={`
        relative border-2 border-dashed rounded-xl p-12 text-center cursor-pointer
        transition-all duration-200 select-none
        ${isDragActive
          ? 'border-rust bg-orange-50 scale-[1.01]'
          : 'border-ink-200 bg-cream hover:border-ink-400 hover:bg-white'
        }
        ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
      `}
    >
      <input {...getInputProps()} />
      <div className="flex flex-col items-center gap-3">
        <span className="text-4xl">{isDragActive ? '📂' : '📄'}</span>
        <div>
          <p className="font-display text-lg font-semibold text-ink-700">{label}</p>
          <p className="font-body text-sm text-ink-400 mt-1">{sublabel}</p>
        </div>
        {!isDragActive && (
          <button
            type="button"
            className="mt-2 px-5 py-2 bg-ink-800 text-paper font-mono text-xs uppercase tracking-widest rounded-lg hover:bg-ink-700 transition-colors"
          >
            Browse files
          </button>
        )}
      </div>
    </div>
  );
}
