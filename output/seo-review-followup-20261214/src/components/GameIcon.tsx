// Shared stroke vocabulary. Labels remain text, never baked into artwork.
const paths = {
  sync: <><path d="M20 7a9 9 0 0 0-15-2L2 8m0-6v6h6M4 17a9 9 0 0 0 15 2l3-3m0 6v-6h-6" /></>,
  download: <path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4" />,
  sound: <><path d="m11 4-6 5H2v6h3l6 5V4Z" /><path d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14" /></>,
  muted: <><path d="m11 4-6 5H2v6h3l6 5V4Z" /><path d="m16 9 6 6m0-6-6 6" /></>,
  new: <path d="M12 5v14M5 12h14" />,
  undo: <path d="m8 3-5 5 5 5M3 8h10a7 7 0 0 1 0 14" />,
  hint: <path d="M9 18h6m-5 3h4M8 14a6 6 0 1 1 8 0c-1 1-1 2-1 2H9s0-1-1-2Z" />,
  notes: <path d="m4 16-1 5 5-1L20 8l-4-4L4 16Zm10-10 4 4" />,
  erase: <path d="m4 14 9-10a2 2 0 0 1 3 0l5 5a2 2 0 0 1 0 3L12 21H8l-4-4a2 2 0 0 1 0-3ZM8 10l8 8M12 21h9" />,
  check: <path d="m5 12 4 4L19 6" />,
  settings: <><path d="M4 7h16M4 17h16" /><circle cx="9" cy="7" r="3" fill="var(--zp-panel)" /><circle cx="15" cy="17" r="3" fill="var(--zp-panel)" /></>,
  library: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
}
export const GameIcon = ({ name }: { name: keyof typeof paths }) => <svg className="zen-control-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>
