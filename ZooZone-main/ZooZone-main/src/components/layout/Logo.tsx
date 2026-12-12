import { useId } from 'react';

/** Biểu tượng khiên ZooZone (giữ nguyên hình dạng logo cũ, tông xanh đêm phát sáng). */
export function LogoMark({ className = 'h-10 w-10' }: { className?: string }) {
  const id = useId();
  const grad = `${id}-grad`;
  const inner = `${id}-inner`;

  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={grad} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9d8bff" />
          <stop offset="55%" stopColor="#4f8bff" />
          <stop offset="100%" stopColor="#6fe3ff" />
        </linearGradient>
        <linearGradient id={inner} x1="14" y1="10" x2="50" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#141b46" />
          <stop offset="100%" stopColor="#0b1030" />
        </linearGradient>
      </defs>
      <path d="M32 4L54 12.5V30.5C54 44.8 44.5 55.6 32 60C19.5 55.6 10 44.8 10 30.5V12.5L32 4Z" fill={`url(#${grad})`} />
      <path
        d="M32 8.2L50 15.2V30.3C50 42.3 42.2 51.3 32 55.2C21.8 51.3 14 42.3 14 30.3V15.2L32 8.2Z"
        fill={`url(#${inner})`}
      />
      <ellipse cx="21.5" cy="27.5" rx="3.1" ry="4.1" transform="rotate(-18 21.5 27.5)" fill={`url(#${grad})`} />
      <ellipse cx="28.3" cy="21.5" rx="3.2" ry="4.4" transform="rotate(-6 28.3 21.5)" fill={`url(#${grad})`} />
      <ellipse cx="35.7" cy="21.5" rx="3.2" ry="4.4" transform="rotate(6 35.7 21.5)" fill={`url(#${grad})`} />
      <ellipse cx="42.5" cy="27.5" rx="3.1" ry="4.1" transform="rotate(18 42.5 27.5)" fill={`url(#${grad})`} />
      <path
        d="M32 29.2C26.2 29.2 21.6 34.4 21.6 39.2C21.6 42.5 24.1 44.6 27.4 44.2C29.1 44 30.5 43.4 32 43.4C33.5 43.4 34.9 44 36.6 44.2C39.9 44.6 42.4 42.5 42.4 39.2C42.4 34.4 37.8 29.2 32 29.2Z"
        fill={`url(#${grad})`}
      />
      <path d="M28.2 34.2H35.8L28.4 40.3H36" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
