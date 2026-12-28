import { Injectable, signal } from '@angular/core';

const KEY = 'app.theme';

/** Thème clair / sombre : classe .theme-dark sur <html>, choix gardé dans le navigateur */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly dark = signal(this.initial());

  constructor() {
    this.apply();
  }

  toggle(): void {
    this.dark.update((d) => !d);
    this.apply();
    try {
      localStorage.setItem(KEY, this.dark() ? 'dark' : 'light');
    } catch {
      /* stockage indisponible */
    }
  }

  private apply(): void {
    document.documentElement.classList.toggle('theme-dark', this.dark());
  }

  private initial(): boolean {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) return saved === 'dark';
    } catch {
      /* stockage indisponible */
    }
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  }
}
