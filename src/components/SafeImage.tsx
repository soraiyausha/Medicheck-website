import { useState } from 'react';
import { Pill } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function SafeImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackLabel,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-teal-50/70 text-slate-500 p-2 select-none"
        role="img"
        aria-label={alt}
      >
        <Pill className="w-5 h-5 text-[#0D9488] opacity-80" aria-hidden="true" />
        {fallbackLabel && (
          <span className="mt-1 text-[11px] font-medium text-slate-600 truncate max-w-full px-1">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
