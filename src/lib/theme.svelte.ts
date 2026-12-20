import { browser } from "$app/environment";
import { DEFAULT_THEME, THEME_STORAGE_KEY, ThemeType, type Theme } from "$lib/theme";

function isTheme(value: unknown): value is Theme {
  return value === ThemeType.Light || value === ThemeType.Dark;
}

function systemTheme(): Theme {
  try {
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? ThemeType.Dark
      : ThemeType.Light;
  } catch {
    return ThemeType.Light;
  }
}

function applyToDocument(theme: Theme) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.classList.remove(ThemeType.Light, ThemeType.Dark);
  root.classList.add(theme);
  root.style.colorScheme = theme;
}

function readStored(): Theme | null {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return isTheme(stored) ? stored : null;
  } catch {
    return null;
  }
}

/** Reactive theme state shared by every component (Svelte 5 runes). */
class ThemeState {
  current = $state<Theme>(ThemeType.Light);
  hasMounted = $state(false);

  /** Call once from the root layout's onMount. */
  init() {
    const initial = readStored() ?? (isTheme(DEFAULT_THEME) ? DEFAULT_THEME : systemTheme());
    this.current = initial;
    applyToDocument(initial);
    this.hasMounted = true;

    // Follow OS changes until the visitor picks a theme themselves.
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (readStored() === null) this.set(systemTheme(), false);
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }

  set(theme: Theme, persist = true) {
    if (!browser) return;
    if (persist) {
      try {
        localStorage.setItem(THEME_STORAGE_KEY, theme);
      } catch {
        // storage unavailable; theme still applies for this visit
      }
    }
    this.current = theme;
    applyToDocument(theme);
  }

  toggle() {
    this.set(this.current === ThemeType.Dark ? ThemeType.Light : ThemeType.Dark);
  }
}

export const themeState = new ThemeState();
