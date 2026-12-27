import { getLang, t } from "./i18n";
import type { LearningModule, ProgressSnapshot } from "./types";

export function getRankTitle(xp: number): string {
  if (xp >= 2400) return t("SiberPress Grandmaster", "Grandmaster SiberPress");
  if (xp >= 1600) return "Cyber Defender";
  if (xp >= 1000) return t("Rust & WASM Architect", "Arsitek Rust & WASM");
  if (xp >= 500) return t("Network & Linux Technician", "Teknisi Jaringan & Linux");
  if (xp >= 150) return t("Lab Explorer", "Penjelajah Lab");
  return t("Beginner (Start Here)", "Pemula (Start Here)");
}

export function renderSkillTreeModal(
  modules: LearningModule[],
  progress: ProgressSnapshot,
  activeModuleId: string,
  onSelect: (moduleId: string) => void,
  onClose: () => void
): HTMLElement {
  const solvedFlags = new Set(progress.solved_flags);
  const solvedQuizzes = new Set(progress.solved_quizzes);
  const totalFlags = modules.reduce((sum, m) => sum + m.flags.length, 0);
  const totalQuizzes = modules.reduce((sum, m) => sum + m.quizzes.length, 0);
  const completedModules = modules.filter(
    (m) => m.flags.length > 0 && m.flags.every((f) => solvedFlags.has(f.id))
  ).length;
  const pct = totalFlags > 0 ? Math.round((solvedFlags.size / totalFlags) * 100) : 0;

  const tiers = [1, 2, 3, 4, 5, 6];
  const tierBlocks = tiers
    .map((tNum) => {
      const tierMods = modules.filter((m) => m.tier_num === tNum);
      if (tierMods.length === 0) return "";
      const tierName = tierMods[0].tier;
      const cards = tierMods
        .map((m) => {
          const flagsDone = m.flags.filter((f) => solvedFlags.has(f.id)).length;
          const quizzesDone = m.quizzes.filter((q) => solvedQuizzes.has(q.id)).length;
          const isDone = flagsDone === m.flags.length;
          const isActive = m.id === activeModuleId;
          return `
            <button
              type="button"
              class="st-card ${isActive ? "active" : ""} ${isDone ? "done" : ""}"
              data-jump-mod="${m.id}"
            >
              <div class="st-card-top">
                <span class="st-mod-num">${t("MODULE", "MODUL")} ${m.number}</span>
                <span class="st-status">${isDone ? t("✓ DONE", "✓ SELESAI") : `${flagsDone}/${m.flags.length} FLAG`}</span>
              </div>
              <strong>${escapeHtml(m.title)}</strong>
              <small>${quizzesDone}/${m.quizzes.length} ${t("quizzes", "kuis")} · ${escapeHtml(m.mode_tags.join(" · "))}</small>
            </button>`;
        })
        .join("");

      return `
        <section class="st-tier">
          <h4 class="st-tier-title">${escapeHtml(tierName)}</h4>
          <div class="st-grid">${cards}</div>
        </section>`;
    })
    .join("");

  const lang = getLang();
  const overlay = document.createElement("div");
  overlay.className = "st-overlay";
  overlay.innerHTML = `
    <div class="st-modal" role="dialog" aria-label="${t("SiberPress 21-Module Curriculum Map", "Peta Kurikulum 21 Modul SiberPress")}">
      <div class="st-header">
        <div>
          <span class="tier-kicker">${t("FULL CURRICULUM · 0 LIMITS · MODULE 0 — MODULE 20", "KURIKULUM LENGKAP · 0 LIMIT · MODUL 0 — MODUL 20")}</span>
          <h2>${lang === "en" ? "Learning Map &amp; <em>Skill Tree</em>" : "Peta Belajar &amp; <em>Skill Tree</em>"}</h2>
        </div>
        <button type="button" class="btn-outline" id="st-close">${t("CLOSE ✕", "TUTUP ✕")}</button>
      </div>

      <div class="st-summary">
        <div class="st-stat"><span>${t("RANK", "PERINGKAT")}</span><strong>${escapeHtml(getRankTitle(progress.xp))}</strong></div>
        <div class="st-stat"><span>${t("COMPLETED MODULES", "MODUL TUNTAS")}</span><strong>${completedModules} / ${modules.length}</strong></div>
        <div class="st-stat"><span>${t("FLAGS UNLOCKED", "FLAG TERBUKA")}</span><strong>${solvedFlags.size} / ${totalFlags}</strong></div>
        <div class="st-stat"><span>${t("QUIZZES SOLVED", "KUIS BENAR")}</span><strong>${solvedQuizzes.size} / ${totalQuizzes}</strong></div>
      </div>

      <div class="st-progress-track">
        <div class="st-progress-fill" style="width:${pct}%"></div>
      </div>

      <div class="st-body">${tierBlocks}</div>
    </div>
  `;

  overlay.addEventListener("click", (ev) => {
    if (ev.target === overlay) onClose();
  });
  overlay.querySelector("#st-close")?.addEventListener("click", onClose);
  overlay.querySelectorAll<HTMLButtonElement>("[data-jump-mod]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.jumpMod;
      if (id) {
        onSelect(id);
        onClose();
      }
    });
  });

  return overlay;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
