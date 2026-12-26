const PATHS = {
  undo: "M9 6 4 11l5 5M4 11h10a5 5 0 0 1 0 10h-3",
  redo: "m15 6 5 5-5 5M20 11H10a5 5 0 0 0 0 10h3",
  bold: "M7 5h6a3.5 3.5 0 0 1 0 7H7V5Zm0 7h7a3.5 3.5 0 0 1 0 7H7v-7Z",
  italic: "M10 5h8M6 19h8M14 5l-4 14",
  underline: "M7 4v7a5 5 0 0 0 10 0V4M5 21h14",
  heading: "M5 5v14M15 5v14M5 12h10M19 13v6",
  list: "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01",
  numbers: "M10 6h10M10 12h10M10 18h10M4 4.5 5.5 4v4M4 15.5c0-1.6 3-1.6 3 0 0 1-3 2-3 3.500h3",
  link: "M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1",
  photo: "M4 5h16v14H4V5Zm0 11 5-5 4 4 3-3 4 4M15.5 9.500h.01",
  gallery: "M4 4h7v7H4V4Zm9 0h7v7h-7V4ZM4 13h7v7H4v-7Zm9 0h7v7h-7v-7Z",
  table: "M4 5h16v14H4V5Zm0 5h16M4 15h16M10 5v14",
  quote: "M5 17h4l2-4V7H5v6h3l-3 4Zm9 0h4l2-4V7h-6v6h3l-3 4Z",
  callout: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 8v5m0-8h.01",
  button: "M4 8h16v8H4V8Zm4 4h8",
  line: "M4 12h16",
  text: "M5 6h14M12 6v13",
  plus: "M12 5v14M5 12h14",
  up: "m6 14 6-6 6 6",
  down: "m6 10 6 6 6-6",
  copy: "M8 8h12v12H8V8Zm-4 8V4h12",
  trash: "M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13",
  grip: "M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01",
  left: "M4 5h16M4 10h9M4 15h16M4 20h9",
  center: "M4 5h16M8 10h8M4 15h16M8 20h8",
  right: "M4 5h16M11 10h9M4 15h16M11 20h9",
  swap: "M4 8h13l-3-3m6 11H7l3 3",
  close: "M6 6l12 12M18 6 6 18",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  ai: "M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2 2-6Zm7 12 .8 2.200L22 18l-2.200.8L19 21l-.8-2.200L16 18l2.200-.8L19 15Z",
  back: "m14 6-6 6 6 6",
  next: "m10 6 6 6-6 6",
  page: "M6 3h9l4 4v14H6V3Zm9 0v4h4M9 12h7M9 16h5",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  history: "M4 12a8 8 0 1 0 3-6.200L4 8M4 4v4h4m4 0v5l3 2",
  check: "m5 12 5 5 9-11",
} as const;
export type IconName = keyof typeof PATHS;
export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={name === "grip" || name === "more" ? 2.6 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
