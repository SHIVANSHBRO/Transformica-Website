// The app's own icons. `Pic` is one of its colour pictures (a small file each,
// in assets/app); `Glyph` is one of its line icons.
const FILES = import.meta.glob("../assets/app/*.svg", { eager: true, query: "?no-inline", import: "default" });
export const PICS = Object.fromEntries(Object.entries(FILES).map(([path, url]) => [path.match(/([\w-]+)\.svg$/)[1], url]));

export function Pic({ name, size = 24, className }) {
  return <img className={className} src={PICS[name]} width={size} height={size} alt="" decoding="async" draggable="false" />;
}

const LINES = {
  home: "M4 11.5 12 4.5l8 7V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z",
  book: "M12 6.5C10.3 5.3 7.9 4.7 4 4.7v13.6c3.9 0 6.3.6 8 1.8 1.7-1.2 4.1-1.8 8-1.8V4.7c-3.9 0-6.3.6-8 1.8Zm0 0v13.6",
  plus: "M12 5v14M5 12h14",
  chart: "M5 20v-7M12 20V4M19 20v-10",
  person: "M15.6 8a3.6 3.6 0 1 1-7.2 0 3.6 3.6 0 0 1 7.2 0ZM4.8 20c.9-3.6 3.7-5.4 7.2-5.4s6.3 1.8 7.2 5.4",
  camera: "M4 8.5A2.5 2.5 0 0 1 6.5 6h1.2l1.1-1.6c.3-.4.7-.6 1.2-.6h4c.5 0 .9.2 1.2.6L16.3 6h1.2A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5zM15.2 12.5a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 0 1 6.4 0Z",
  search: "M17.2 11a6.2 6.2 0 1 1-12.4 0 6.2 6.2 0 0 1 12.4 0ZM20 20l-4.5-4.5",
  barcode: "M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3M8 8v8M11 8v8M14 8v8M16.5 8v8",
  mic: "M12 3.5a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0v-5a3 3 0 0 1 3-3ZM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3",
  send: "M20.5 3.5 10 14M20.5 3.5l-6.6 17-3.9-6.5-6.5-3.9z",
  check: "M5 12.5l4.5 4.5L19 7.5",
  back: "M15 6l-6 6 6 6",
  chev: "M9 6l6 6-6 6",
  clock: "M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM12 7.5V12l3 2",
  copy: "M9 9h9a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 18 20H9a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 9 9ZM4.5 15V5.5A1.5 1.5 0 0 1 6 4h9",
  scale: "M8 4h8a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4ZM8 10.5a5.4 5.4 0 0 1 8 0l-2.3 2.2a2.4 2.4 0 0 0-3.4 0z",
  video: "M4 7.5A1.5 1.5 0 0 1 5.5 6h8A1.5 1.5 0 0 1 15 7.5v9a1.5 1.5 0 0 1-1.5 1.5h-8A1.5 1.5 0 0 1 4 16.5zM15 11l5-3v8l-5-3",
  dumbbell: "M6.5 7v10M17.5 7v10M3.2 9.6v4.8M20.8 9.6v4.8M6.5 12h11",
};

export function Glyph({ name, size = 20, weight = 1.9, className }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={LINES[name]} />
    </svg>
  );
}
