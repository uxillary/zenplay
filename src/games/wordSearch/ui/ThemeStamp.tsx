// Small original line illustrations; decorative companions to the theme names.
export const ThemeStamp = ({ theme }: { theme: string }) => <svg className="word-search-theme-stamp" viewBox="0 0 32 32" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
  {theme === 'Animals' ? <><ellipse cx="8" cy="11" rx="3" ry="4" /><ellipse cx="16" cy="7" rx="3" ry="4" /><ellipse cx="24" cy="11" rx="3" ry="4" /><path d="M8 24c0-5 5-10 8-10s8 5 8 10c0 5-5 4-8 2-3 2-8 3-8-2Z" /></>
    : theme === 'Garden' ? <><path d="M16 28V16M16 25C7 25 5 20 5 17c7 0 11 3 11 8ZM16 22c8 0 11-4 11-8-7 0-11 4-11 8Z" /><circle cx="16" cy="10" r="4" /><path d="M12 5c0-5 8-5 8 0m1 2c5-1 6 7 1 8M11 7c-5-1-6 7-1 8" /></>
      : theme === 'Food' || theme === 'Orchard' ? <><path d="M16 10C7 3 1 13 5 22c3 8 7 8 11 5 4 3 8 3 11-5 4-9-2-19-11-12ZM16 10c0-6 3-8 8-8 0 5-3 8-8 8Z" /></>
        : theme === 'Seaside' ? <><path d="M4 19C4 1 28 1 28 19L20 26h-8L4 19ZM16 7v15M9 9l5 14M23 9l-5 14M6 16l7 8M26 16l-7 8M12 29h8" /></>
          : theme === 'Riverside' ? <><path d="M3 23q6-5 13 0t13 0M4 28q6-5 13 0t12 0m-23-15 5 7h12l5-7H6Zm11-1V2L7 12h10Z" /></>
            : theme === 'Starlight' ? <><path d="m16 3 4 8 9 1-6 6 1 10-8-5-8 5 1-10-6-6 9-1 4-8Z" /></>
          : theme === 'Home' ? <><path d="m3 15 13-11 13 11M7 12v16h18V12M13 28v-9h6v9M10 13h3" /></>
            : <><path d="M16 28V13M16 23C3 24 3 10 5 4c13-1 23 4 22 11-1 8-8 8-11 8ZM8 8l15 11" /></>}
</svg>
