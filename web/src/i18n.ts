export type Lang = "en" | "id";

const STORAGE_LANG = "cyberpress_lang_v1";
const LEGACY_STORAGE_LANG = "siberpress_lang_v1";

let currentLang: Lang = loadInitialLang();

function loadInitialLang(): Lang {
  try {
    const saved =
      window.localStorage.getItem(STORAGE_LANG) ??
      window.localStorage.getItem(LEGACY_STORAGE_LANG);
    if (saved === "id" || saved === "en") return saved;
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
    document.title =
      lang === "en"
        ? "CyberPress — Open-Source IT, Networking, 3D Hardware, Rust & Cybersecurity Lab"
        : "CyberPress — Lab Editorial IT, Jaringan, Hardware 3D, Rust & Cybersecurity";
  }
}

export function t(en: string, id: string): string {
  return currentLang === "en" ? en : id;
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
