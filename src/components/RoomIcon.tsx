const shapes = {
  play: <path d="m9 5 10 7-10 7V5Z" />,
  arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
  leaf: <><path d="M20 4C9 2 3 7 5 14c2 7 14 7 15-10Z" /><path d="M4 21 16 9M9 16v-5m0 5h5" /></>,
  shield: <><path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z" /><path d="m8 12 3 3 5-6" /></>,
  offline: <><path d="M5 16a5 5 0 0 1 1-10 7 7 0 0 1 13 3 4 4 0 0 1 0 8" /><path d="m9 17 3 3 5-6" /></>,
  star: <path d="m12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.3-5.7-3-5.7 3 1.1-6.3-4.6-4.5 6.4-.9L12 3Z" />,
  profile: <><circle cx="12" cy="8" r="4" /><path d="M4 21v-2a8 8 0 0 1 16 0v2" /></>,
  settings: <><path d="M3 7h18M3 17h18" /><circle cx="8" cy="7" r="3" /><circle cx="16" cy="17" r="3" /></>,
  download: <path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4" />,
}

export const RoomIcon = ({ name }: { name: keyof typeof shapes }) => <svg className="zp-room-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{shapes[name]}</svg>
