import type { ThemeMode } from './types';

/**
 * Palette del design (Lovable, progetto «design-TuHogar»): tutto parte da una sola tonalità.
 * I gialli e i verdi chiari hanno bisogno di un accento più scuro per restare leggibili.
 */
export function themeVars(hue: number, mode: ThemeMode): Record<string, string> {
  const h = ((Math.round(hue) % 360) + 360) % 360;
  const yellowish = h >= 40 && h <= 190;
  if (mode === 'dark') {
    return {
      '--hue': String(h),
      '--bg': `hsl(${h} 24% 9%)`,
      '--surface': `hsl(${h} 20% 13%)`,
      '--surface-2': `hsl(${h} 17% 18%)`,
      '--border': `hsl(${h} 14% 25%)`,
      '--text': `hsl(${h} 25% 96%)`,
      '--muted': `hsl(${h} 12% 74%)`,
      '--accent': `hsl(${h} 75% ${yellowish ? 52 : 62}%)`,
      '--accent-hover': `hsl(${h} 75% ${yellowish ? 58 : 68}%)`,
      '--accent-soft': `hsl(${h} 70% 62% / 0.16)`,
      '--accent-text': `hsl(${h} 85% 80%)`,
      '--on-accent': `hsl(${h} 45% 9%)`,
      '--danger': '#f07f75',
      '--danger-soft': '#ec5d5129',
      '--ok': '#6ecf9e',
      '--ok-soft': '#53c68c29',
      '--warning': '#f2bc5f',
      '--warning-soft': '#f0b04229',
      '--shadow-sm': `0 1px 2px hsl(${h} 40% 3% / 0.4)`,
      '--shadow-md': `0 10px 30px -12px hsl(${h} 50% 3% / 0.6)`,
      '--shadow-glow': `0 10px 28px -10px hsl(${h} 75% 55% / 0.55)`,
      'color-scheme': 'dark',
    };
  }
  return {
    '--hue': String(h),
    '--bg': `hsl(${h} 35% 97%)`,
    '--surface': `hsl(${h} 30% 100%)`,
    '--surface-2': `hsl(${h} 28% 94%)`,
    '--border': `hsl(${h} 18% 86%)`,
    '--text': `hsl(${h} 28% 12%)`,
    '--muted': `hsl(${h} 10% 36%)`,
    '--accent': `hsl(${h} 60% ${yellowish ? 30 : 42}%)`,
    '--accent-hover': `hsl(${h} 60% ${yellowish ? 25 : 36}%)`,
    '--accent-soft': `hsl(${h} 70% 55% / 0.12)`,
    '--accent-text': `hsl(${h} 60% ${yellowish ? 26 : 34}%)`,
    '--on-accent': '#ffffff',
    '--danger': '#bf2f22',
    '--danger-soft': '#e840301f',
    '--ok': '#206f47',
    '--ok-soft': '#3399661f',
    '--warning': '#97560c',
    '--warning-soft': '#f29e0d29',
    '--shadow-sm': `0 1px 2px hsl(${h} 30% 20% / 0.08)`,
    '--shadow-md': `0 12px 30px -14px hsl(${h} 30% 25% / 0.22)`,
    '--shadow-glow': `0 10px 24px -10px hsl(${h} 60% 40% / 0.45)`,
    'color-scheme': 'light',
  };
}

export function applyTheme(hue: number, mode: ThemeMode) {
  const root = document.documentElement;
  root.dataset.theme = mode;
  for (const [k, v] of Object.entries(themeVars(hue, mode))) {
    if (k === 'color-scheme') root.style.colorScheme = v;
    else root.style.setProperty(k, v);
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', themeVars(hue, mode)['--bg']);
}
