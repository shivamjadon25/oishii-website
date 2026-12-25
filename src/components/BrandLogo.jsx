import { useState } from 'react';

export default function BrandLogo({ className = 'h-10 w-10', rounded = 'rounded-xl' }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center bg-vermilion text-sm font-bold text-white shadow-sm ${rounded} ${className}`}
      >
        美
      </div>
    );
  }

  return (
    <img
      src="/logo.jpg"
      alt="Oishii Cloud Box"
      onError={() => setFailed(true)}
      className={`shrink-0 bg-[#fbf8f3] object-contain shadow-sm ${rounded} ${className}`}
    />
  );
}
