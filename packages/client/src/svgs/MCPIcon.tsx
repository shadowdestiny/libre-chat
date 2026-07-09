import { JSX } from 'react/jsx-runtime';

export default function MCPIcon({ className }: { className?: string }): JSX.Element {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M7 17L12 6L17 17"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M7 17H17"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <circle cx="7" cy="17" r="2.25" fill="currentColor" />
      <circle cx="12" cy="6" r="2.25" fill="currentColor" />
      <circle cx="17" cy="17" r="2.25" fill="currentColor" />
    </svg>
  );
}
