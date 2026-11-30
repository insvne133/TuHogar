import type { ThemeMode } from './types';

/** Calcola tutta la palette dell'app partendo da una sola tonalità (0–359). */
export function themeVars(hue: number, mode: ThemeMode): Record<string, string> {
  const h = ((Math.round(hue) % 360) + 360) % 360;
  // I gialli e i verdi chiari hanno bisogno di meno luminosità per restare leggibili su fondo chiaro.
  const yellowish = h >= 40 && h <= 190;
  if (mode === 'dark') {
    return {
      '--bg': `hsl(${h} 22% 7%)`,
      '--surface': `hsl(${h} 18% 11%)`,
      '--surface-2': `hsl(${h} 16% 15%)`,
      '--border': `hsl(${h} 14% 22%)`,
      '--text': `hsl(${h} 20% 94%)`,
      '--muted': `hsl(${h} 10% 68%)`,
      '--accent': `hsl(${h} 80% ${yellowish ? 55 : 68}%)`,
      '--accent-soft': `hsl(${h} 60% 25% / 0.55)`,
      '--on-accent': `hsl(${h} 40% 8%)`,
      '--danger': 'hsl(0 80% 68%)',
      '--ok': 'hsl(145 55% 55%)',
      'color-scheme': 'dark',
    };
  }
  return {
    '--bg': `hsl(${h} 30% 97%)`,
    '--surface': '#ffffff',
    '--surface-2': `hsl(${h} 30% 93%)`,
    '--border': `hsl(${h} 18% 84%)`,
    '--text': `hsl(${h} 30% 12%)`,
    '--muted': `hsl(${h} 10% 38%)`,
    '--accent': `hsl(${h} 75% ${yellowish ? 30 : 42}%)`,
    '--accent-soft': `hsl(${h} 70% 88%)`,
    '--on-accent': '#ffffff',
    '--danger': 'hsl(0 70% 42%)',
    '--ok': 'hsl(145 60% 30%)',
    'color-scheme': 'light',
  };
}

export function applyTheme(hue: number, mode: ThemeMode) {
  const root = document.documentElement;
  for (const [k, v] of Object.entries(themeVars(hue, mode))) {
    if (k === 'color-scheme') root.style.colorScheme = v;
    else root.style.setProperty(k, v);
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', themeVars(hue, mode)['--bg']);
}
