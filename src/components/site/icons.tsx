import type { ReactNode } from "react";

const paths = {
  shield: (
    <>
      <path d="M12 3 4 6v6c0 4.5 3.4 8.4 8 9 4.6-.6 8-4.5 8-9V6l-8-3Z" />
      <path d="m8.5 12 2.5 2.5 4.5-5" />
    </>
  ),
  chat: (
    <>
      <path d="M4 5h16v11H9l-5 4V5Z" />
      <path d="M8 9.5h8M8 12.5h5" />
    </>
  ),
  wallet: (
    <>
      <path d="M3 7h16a2 2 0 0 1 2 2v9H5a2 2 0 0 1-2-2V7Z" />
      <path d="M3 7l12-4 2 4M16 13h2" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  ),
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" />,
  pin: (
    <>
      <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </>
  ),
  compass: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" />
    </>
  ),
  plane: <path d="M10.5 13.5 3 11l1.5-1.5 8 1L17 6a2.1 2.1 0 0 1 3 3l-4.5 4.5 1 8L15 23l-2.5-7.5L9 19v3l-1.5 1-1-4-4-1 1-1.5h3l3.5-3.5Z" />,
  car: (
    <>
      <path d="M3 16v-4l2.2-5A2 2 0 0 1 7 6h10a2 2 0 0 1 1.8 1l2.2 5v4H3Z" />
      <path d="M3 12h18M6 19v-3M18 19v-3" />
      <circle cx="7" cy="14" r=".8" />
      <circle cx="17" cy="14" r=".8" />
    </>
  ),
  map: (
    <>
      <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z" />
      <path d="M9 4v14M15 6v14" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="1.5" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>
  ),
  hotel: (
    <>
      <path d="M4 21V5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v16M16 10h3a1 1 0 0 1 1 1v10M2 21h20" />
      <path d="M8 8h1M11 8h1M8 12h1M11 12h1M8 16h4v5H8z" />
    </>
  ),
  ticket: (
    <>
      <path d="M3 8a2 2 0 0 0 0 4v0a2 2 0 0 1 0 4v2h18v-2a2 2 0 0 1 0-4 2 2 0 0 1 0-4V6H3v2Z" />
      <path d="M14 6v12" strokeDasharray="2 2" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="1.5" />
      <path d="m3 7 9 6 9-6" />
    </>
  ),
  route: (
    <>
      <circle cx="6" cy="18" r="2.5" />
      <circle cx="18" cy="6" r="2.5" />
      <path d="M8.5 18H16a3.5 3.5 0 0 0 0-7H8a3.5 3.5 0 0 1 0-7h7.5" />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof paths;

export function Icon({ name, className = "" }: { name: IconName; className?: string }) {
  return (
    <svg
      className={`ico ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

const bodies: Record<number, ReactNode> = {
  4: (
    <>
      <path d="M6 36V31q0-5 6-6l18-3 14-10q4-2 10-2h20q6 0 10 4l10 8 14 3q6 1 6 6v5" />
      <path d="M44 22h46M64 10v12" />
    </>
  ),
  7: (
    <>
      <path d="M6 36V27q0-5 6-6l12-2 10-11q2-2 6-2h48q5 0 8 4l8 10q10 2 10 8v8" />
      <path d="M30 19h72M58 6v13M80 6v13" />
    </>
  ),
  16: (
    <>
      <path d="M6 36V14q0-8 8-8h82q6 0 10 6l8 10v14" />
      <path d="M6 20h104M32 6v14M54 6v14M76 6v14M96 6v14" />
    </>
  ),
};
const wheels: Record<number, number[]> = { 4: [32, 92], 7: [30, 94], 16: [28, 96] };

export function CarIcon({ seats }: { seats: 4 | 7 | 16 }) {
  return (
    <svg
      className="car"
      viewBox="0 0 120 48"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.3}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {bodies[seats]}
      <path d="M0 43h120" strokeDasharray="2 4" opacity=".5" />
      {wheels[seats].map((x) => (
        <g key={x}>
          <circle cx={x} cy="36" r="7" />
          <circle cx={x} cy="36" r="2.4" />
        </g>
      ))}
    </svg>
  );
}

export function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M13.6 21v-7.4h2.6l.4-3.1h-3V8.6c0-.9.3-1.5 1.6-1.5h1.6V4.3a21 21 0 0 0-2.4-.1c-2.4 0-4 1.4-4 4.1v2.2H7.8v3.1h2.6V21h3.2Z" />
    </svg>
  );
}

/** Google Maps pin in the brand colours (fills are fixed, not currentColor). */
export function GoogleMapsIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="gmaps-ico">
      <path fill="#1a73e8" d="M12 1.8A7.4 7.4 0 0 0 4.6 9.2c0 1.6.5 3 1.3 4.3L12 9.2Z" />
      <path fill="#ea4335" d="M12 1.8a7.4 7.4 0 0 1 5.8 2.8L12 9.2l-6.1 4.3a7.3 7.3 0 0 1 0-8.6A7.4 7.4 0 0 1 12 1.8Z" />
      <path fill="#4285f4" d="M17.8 4.6A7.3 7.3 0 0 1 19.4 9.2c0 1.6-.5 3-1.3 4.3L12 9.2Z" />
      <path fill="#fbbc04" d="M5.9 13.5 12 9.2l6.1 4.3c-1.5 2.4-3.6 4.4-5 6.9-.3.5-.5 1.1-.6 1.6a.5.5 0 0 1-1 0c-.1-.5-.3-1.1-.6-1.6-1.4-2.5-3.5-4.5-5-6.9Z" />
      <path fill="#34a853" d="M18.1 13.5c-1.5 2.4-3.6 4.4-5 6.9-.3.5-.5 1.1-.6 1.6a.5.5 0 0 1-1 0L12 9.2Z" />
      <circle cx="12" cy="9.2" r="2.6" fill="#fff" />
    </svg>
  );
}

export function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.8-1.2.2-.6.2-1.1.1-1.2l-.4-.2Z" />
    </svg>
  );
}
