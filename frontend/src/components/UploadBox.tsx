import { useRef, useState, type DragEvent } from 'react';
import { cn } from '@/lib/cn';

interface UploadBoxProps {
  onFileSelected: (file: File) => void;
  accept?: string;
  disabled?: boolean;
}

export function UploadBox({
  onFileSelected,
  accept = '.xlsx,.csv',
  disabled = false,
}: UploadBoxProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);

  const handleFile = (file: File | undefined): void => {
    if (!file) {
      return;
    }
    setFileName(file.name);
    onFileSelected(file);
  };

  const onDrop = (event: DragEvent<HTMLDivElement>): void => {
    event.preventDefault();
    setDragging(false);
    if (!disabled) {
      handleFile(event.dataTransfer.files[0]);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => !disabled && inputRef.current?.click()}
      onKeyDown={(event) => event.key === 'Enter' && !disabled && inputRef.current?.click()}
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      className={cn(
        'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-10 text-center transition',
        dragging
          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40'
          : 'border-slate-300 hover:border-brand-400 dark:border-slate-700',
        disabled && 'cursor-not-allowed opacity-60',
      )}
    >
      <span className="text-3xl">📄</span>
      <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
        {fileName ?? 'Drop an .xlsx or .csv file here, or click to browse'}
      </p>
      <p className="text-xs text-slate-400">A column named “url” is detected automatically.</p>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        disabled={disabled}
        onChange={(event) => handleFile(event.target.files?.[0])}
      />
    </div>
  );
}
