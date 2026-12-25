const P = {
  home: "M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z",
  user: "M12 12.500a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4.500 20.500c.8-4 3.700-5.500 7.500-5.500s6.700 1.500 7.500 5.500",
  chart: "M4 20h16M7 16v-5M12 16V6M17 16v-8",
  chat: "M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-7l-5 4v-4H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z",
  mood: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M8.5 14.2c1.8 2.4 5.2 2.4 7 0M9 9.6v.6M15 9.6v.6",
  book: "M12 7c-2-1.7-5-2-8-1.6V18c3-.4 6-.1 8 1.6 2-1.7 5-2 8-1.6V5.4c-3-.4-6-.1-8 1.6m0 0v12.5",
  leaf: "M5 19c0-9 5-14 15-14 0 10-5 14-11 14-2.5 0-4-1.5-4-4M5 20c2-5 5-8 9-9.5",
  pen: "M4 20l1-4L16 5l3 3L8 19zM14 7l3 3",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 7v5l3.5 2",
  gear: "M4 7h9M17 7h3M4 17h3M11 17h9M15 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5M9 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5",
  help: "M12 20.5S4 16 4 9.8A4.3 4.3 0 0 1 12 7.5a4.3 4.3 0 0 1 8 2.3C20 16 12 20.5 12 20.5z",
  mic: "M12 14.5a3 3 0 0 0 3-3v-5a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3M6 11a6 6 0 0 0 12 0M12 17v3.5",
  send: "M5 12h14M13 6l6 6-6 6", back: "M19 12H5M11 6l-6 6 6 6", next: "M9 5l7 7-7 7",
  pause: "M9 6v12M15 6v12", play: "M8 5.5v13l10.5-6.5z", stop: "M7 7h10v10H7z", redo: "M5 12a7 7 0 1 0 2.3-5.2M5 4.5V9h4.5",
  trash: "M5 7h14M10 7V4.5h4V7M7 7l.8 12.5h8.4L17 7M10.5 11v5M13.5 11v5",
  sound: "M4 10v4h3.5L12 18V6L7.5 10zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11", mute: "M4 10v4h3.5L12 18V6L7.5 10zM16 10l4.5 4.5M20.5 10 16 14.5",
  close: "M6 6l12 12M18 6 6 18", check: "M5 12.5l4.5 4.5L19 7.5", search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M16 16l4.5 4.5",
  globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M3 12h18M12 3c3 3 3.5 6 3.5 9s-.5 6-3.5 9c-3-3-3.5-6-3.5-9S9 6 12 3",
  moon: "M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z", sun: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8M12 2.5V5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3 7 7M17 17l1.7 1.7M18.7 5.3 17 7M7 17l-1.7 1.7", auto: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 3v18M12 7l6 0M12 12h9M12 17h6",
  download: "M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 20h14", out: "M10 5H5v14h5M15 8l4 4-4 4M19 12H9", shield: "M12 3.5l7 2.5v5.5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z", phone: "M6 4h3l1.5 4L8.5 9.5a12 12 0 0 0 6 6L16 13.5l4 1.5v3a2 2 0 0 1-2 2A14 14 0 0 1 4 6a2 2 0 0 1 2-2z", bell: "M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5h4",
} as const;
export type IconName = keyof typeof P;
export const Icon = ({ name, size = 22, className = "" }: { name: IconName; size?: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`shrink-0 ${["send", "back", "next", "out"].includes(name) ? "flip" : ""} ${className}`}><path d={P[name]} /></svg>
);
export const Logo = ({ size = 30 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="var(--soft5)" /><circle cx="20" cy="17" r="7" fill="var(--sun)" /><path d="M2.5 26C9 20 14 22 20 26s11 4 17.5-1A19 19 0 0 1 2.5 26z" fill="var(--hill3)" /></svg>
);
const FACE = ["#9fb2dd", "#b7b4e2", "#d3c5ec", "#f1cfc4", "#ffd999"];
const SMILE = ["M13 27.5c3-4.5 11-4.5 14 0", "M14 26.5c3-2.5 9-2.5 12 0", "M14 25.5h12", "M13.5 24c3 3.5 10 3.5 13 0", "M12.5 22.5c2 7 13 7 15 0z"];
export const Face = ({ score, size = 44 }: { score: number; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="shrink-0"><circle cx="20" cy="20" r="19" fill={FACE[score - 1]} /><g fill="none" stroke="#2b2d5c" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={SMILE[score - 1]} fill={score === 5 ? "#7a3f5e" : "none"} /><path d={score === 5 ? "M11.5 17c1-2 3.5-2 4.5 0M24 17c1-2 3.5-2 4.5 0" : "M14 15.5v1.5M26 15.5v1.5"} /></g></svg>
);
