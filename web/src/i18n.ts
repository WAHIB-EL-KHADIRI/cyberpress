import { UI_FR } from "./i18n-fr";

export type Lang = "en" | "id" | "fr";

const STORAGE_LANG = "cyberpress_lang_v1";
const LEGACY_STORAGE_LANG = "siberpress_lang_v1";

let currentLang: Lang = loadInitialLang();

function loadInitialLang(): Lang {
  try {
    const saved =
      window.localStorage.getItem(STORAGE_LANG) ??
      window.localStorage.getItem(LEGACY_STORAGE_LANG);
    if (saved === "id" || saved === "en" || saved === "fr") return saved;
  } catch {
    // Ignore storage errors in private browsing
  }
  return "en";
}

export function getLang(): Lang {
  return currentLang;
}

export function isEn(): boolean {
  return currentLang === "en";
}

export function setLang(lang: Lang): void {
  currentLang = lang;
  try {
    window.localStorage.setItem(STORAGE_LANG, lang);
  } catch {
    // Ignore storage errors
  }
  if (typeof document !== "undefined") {
    document.documentElement.lang = lang;
    const titles: Record<Lang, string> = {
      en: "CyberPress — Open-Source IT, Networking, 3D Hardware, Rust & Cybersecurity Lab",
      id: "CyberPress — Lab Editorial IT, Jaringan, Hardware 3D, Rust & Cybersecurity",
      fr: "CyberPress — Lab open source : IT, réseaux, matériel 3D, Rust et cybersécurité",
    };
    document.title = titles[lang];
  }
}

export function t(en: string, id: string): string {
  if (currentLang === "id") return id;
  if (currentLang === "fr") return UI_FR.get(en) ?? en;
  return en;
}

/**
 * Runs a full DOM re-render while preserving active <input>/<textarea> focus & cursor selection.
 * Fixes the bug where typing inside search inputs drops focus on every keystroke.
 */
export function preserveFocusAfter(container: HTMLElement, renderFn: () => void): void {
  const active = document.activeElement;
  let focusId: string | null = null;
  let selStart: number | null = null;
  let selEnd: number | null = null;

  if (
    active instanceof HTMLElement &&
    container.contains(active) &&
    active.id &&
    (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement)
  ) {
    focusId = active.id;
    selStart = active.selectionStart;
    selEnd = active.selectionEnd;
  }

  renderFn();

  if (focusId) {
    const next = container.querySelector(`#${CSS.escape(focusId)}`);
    if (next instanceof HTMLInputElement || next instanceof HTMLTextAreaElement) {
      next.focus({ preventScroll: true });
      if (selStart !== null && selEnd !== null) {
        try {
          next.setSelectionRange(selStart, selEnd);
        } catch {
          // Some input types like search may ignore setSelectionRange on certain browsers
        }
      }
    }
  }
}
