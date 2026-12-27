import { computeStreakDays, toLocalIsoDate } from "./dashboard-view";
import { getLang, t } from "./i18n";
import { getRankTitle } from "./skill-tree";
import type { UiStateSnapshot } from "./types";

export interface ProfileHandlers {
  onRename: (name: string) => void;
  onResetAllProgress: () => void;
  onBackToDashboard: () => void;
}

let confirmWipePending = false;

export function renderProfileView(
  container: HTMLElement,
  state: UiStateSnapshot,
  handlers: ProfileHandlers
): void {
  const lang = getLang();
  const solvedFlags = new Set(state.progress.solved_flags);
  const solvedQuizzes = new Set(state.progress.solved_quizzes);
  const totalFlags = state.modules.reduce((acc, m) => acc + m.flags.length, 0);
  const pct = totalFlags > 0 ? Math.min(100, Math.round((solvedFlags.size / totalFlags) * 100)) : 0;
  const streak = computeStreakDays(state.progress.activity_dates);
  const rank = getRankTitle(state.progress.xp);

  const hwDone = ["flag-3d-pc", "flag-3d-net", "flag-3d-rack", "flag-3d-forensics"].some((id) =>
    solvedFlags.has(id)
  );
  const checklist = [
    {
      label: t("Set your learner name for your certificate", "Atur nama pembelajar untuk sertifikat"),
      done: state.progress.learner_name.trim().length > 0
    },
    {
      label: t("Solve at least 1 Quiz or Guided View Site Question", "Jawab minimal 1 Kuis / Soal View Site dengan benar"),
      done: solvedQuizzes.size + state.progress.solved_guided.length >= 1
    },
    {
      label: t("Unlock your first Flag in WASM Terminal / View Site", "Buka Flag pertama di Terminal / View Site WASM"),
      done: solvedFlags.size >= 1
    },
    {
      label: t("Assemble & Boot at least 1 Cold Boot 3D Lab (7+3)", "Rakit & Boot minimal 1 Lab 3D Cold Boot (7+3)"),
      done: hwDone
    }
  ];
  const readyPct = Math.round((checklist.filter((c) => c.done).length / checklist.length) * 100);

  const cells: string[] = [];
  const d = new Date();
  d.setDate(d.getDate() - 111);
  for (let i = 0; i < 112; i++) {
    const iso = toLocalIsoDate(d);
    const cnt = state.progress.activity_dates[iso] ?? 0;
    const lvl = cnt === 0 ? 0 : cnt < 2 ? 1 : cnt < 5 ? 2 : 3;
    cells.push(`<span class="hm-cell lvl-${lvl}" title="${iso}: ${cnt} ${t("actions", "aksi belajar")}"></span>`);
    d.setDate(d.getDate() + 1);
  }

  const axisLabels =
    lang === "fr"
      ? ["Fondations & DNS", "Linux & Python", "Frontend & 3D", "Rust & WASM", "Cyber & SOC", "IA & Systèmes"]
      : lang === "en"
      ? ["Foundations & DNS", "Linux & Python", "Frontend & 3D", "Rust & WASM", "Cyber & SOC", "AI & Systems"]
      : ["Fondasi & DNS", "Linux & Python", "Frontend & 3D", "Rust & WASM", "Cyber & SOC", "AI & Arsitektur"];
  const tierPcts: number[] = [];

  const tierMatrixHtml = [1, 2, 3, 4, 5, 6]
    .map((tierN) => {
      const mods = state.modules.filter((m) => m.tier_num === tierN);
      const tFlags = mods.reduce((a, m) => a + m.flags.length, 0);
      const tDone = mods.reduce(
        (a, m) => a + m.flags.filter((f) => solvedFlags.has(f.id)).length,
        0
      );
      const tPct = tFlags > 0 ? Math.round((tDone / tFlags) * 100) : 0;
      tierPcts.push(Math.max(14, tPct));
      const name = mods[0]?.tier ?? `${t("Tier", "Tingkat")} ${tierN}`;
      return `
        <div class="skill-row">
          <div class="skill-row-top">
            <span>${escapeHtml(name)}</span>
            <strong>${tPct}% (${tDone}/${tFlags} ${t("Flags", "Flag")})</strong>
          </div>
          <div class="wm-track"><div class="wm-fill ${tPct === 100 ? "done" : ""}" style="width:${tPct}%"></div></div>
        </div>`;
    })
    .join("");

  const radarSvg = buildHexRadarSvg(axisLabels, tierPcts);

  const badgesHtml = state.badges
    .map(
      (b) => `
        <div class="badge-card ${b.unlocked ? "unlocked" : "locked"}">
          <div class="badge-icon">${b.icon}</div>
          <div>
            <strong>${escapeHtml(b.title)}</strong>
            <small>${escapeHtml(b.description)}</small>
          </div>
        </div>`
    )
    .join("");

  const todayDisplay = new Date().toLocaleDateString(lang === "id" ? "id-ID" : lang === "fr" ? "fr-FR" : "en-US", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });

  container.innerHTML = `
    <div class="profile-shell">
      <div class="profile-header">
        <div>
          <span class="tier-kicker">${t("LEARNER PROFILE, SKILL RADAR & CERTIFICATE v4.2", "PROFIL PEMBELAJAR, SKILL RADAR & SERTIFIKAT v4.2")}</span>
          <h1>${escapeHtml(state.progress.learner_name)} — <em>${escapeHtml(rank)}</em></h1>
          <p class="article-subtitle">🔥 ${t("Streak", "Streak")} ${streak} ${t("days", "hari")} · ❄ ${state.progress.streak_freezes} Freeze · ${state.progress.xp} XP · ${solvedFlags.size}/43 ${t("Flags", "Flag")} · ${solvedQuizzes.size + state.progress.solved_guided.length} ${t("Solved", "Soal Tuntas")}</p>
        </div>
        <div class="profile-name-box">
          <input type="text" id="prof-name-input" value="${escapeAttr(state.progress.learner_name)}" placeholder="${t("Name on certificate", "Nama di sertifikat")}" maxlength="40" />
          <button type="button" class="btn-primary" id="prof-save-name">${t("SAVE NAME", "SIMPAN NAMA")}</button>
          <button type="button" class="btn-outline" id="prof-back">← DASHBOARD</button>
        </div>
      </div>

      <div class="profile-grid">
        <section class="side-card">
          <div class="side-card-head">
            <span>${t("PROFILE READINESS", "KESIAPAN PROFIL")}</span>
            <strong>${readyPct}% ${t("READY", "SIAP")}</strong>
          </div>
          <div class="checklist-stack">
            ${checklist
              .map(
                (c) => `<div class="check-row ${c.done ? "done" : ""}">
                  <span>${c.done ? "✓" : "○"}</span>
                  <span>${escapeHtml(c.label)}</span>
                </div>`
              )
              .join("")}
          </div>
        </section>

        <section class="side-card">
          <div class="side-card-head">
            <span>${t("ACTIVITY HEATMAP (16 WEEKS)", "HEATMAP AKTIVITAS (16 MINGGU)")}</span>
            <span>${t("LOCAL AUTO-SAVE", "AUTO-SAVE LOKAL")}</span>
          </div>
          <div class="hm-full-grid">${cells.join("")}</div>
          <div class="hm-legend">
            <span>${t("Less", "Sepi")}</span>
            <span class="hm-cell lvl-0"></span>
            <span class="hm-cell lvl-1"></span>
            <span class="hm-cell lvl-2"></span>
            <span class="hm-cell lvl-3"></span>
            <span>${t("More", "Aktif")}</span>
          </div>
        </section>
      </div>

      <section class="side-card">
        <div class="side-card-head">
          <span>${t("HEXAGONAL SKILL MATRIX RADAR (6 COMPETENCY PILLARS)", "SKILL MATRIX RADAR HEKSAGONAL (6 PILAR KOMPETENSI)")}</span>
          <span>${t("CURRICULUM MODULE 0 — MODULE 20", "KURIKULUM MODUL 0 — MODUL 20")}</span>
        </div>
        <div class="radar-split">
          <div class="radar-svg-wrap">${radarSvg}</div>
          <div class="skill-matrix">${tierMatrixHtml}</div>
        </div>
      </section>

      <section class="side-card">
        <div class="side-card-head">
          <span>${t("BADGE COLLECTION", "KOLEKSI BADGES")} (${state.badges.filter((b) => b.unlocked).length}/${state.badges.length})</span>
          <span>${t("UNLOCK BY COMPLETING MODULES & 3D LABS", "BUKA DENGAN MENYELESAIKAN MODUL & LAB 3D")}</span>
        </div>
        <div class="badges-grid">${badgesHtml}</div>
      </section>

      <section class="cert-card">
        <div class="cert-border">
          <div class="cert-kicker">CYBERPRESS OPEN-SOURCE ACADEMY · RUST WASM v4.2 EDITION</div>
          <h2 class="cert-title">${t("Certificate of <em>Completion</em>", "Sertifikat <em>Penyelesaian</em>")}</h2>
          <p class="cert-sub">${t(
            "Awarded in recognition of self-directed hands-on mastery in IT, 3D Hardware, Networking, Linux, Rust & Cybersecurity to:",
            "Diberikan sebagai bukti dedikasi belajar mandiri IT, Hardware 3D, Jaringan, Linux, Rust, & Cybersecurity kepada:"
          )}</p>
          <div class="cert-name">${escapeHtml(state.progress.learner_name)}</div>
          <div class="cert-meta">
            ${t("Rank:", "Peringkat:")} <strong>${escapeHtml(rank)}</strong> · ${t("Progress:", "Progres:")} <strong>${pct}%</strong> (${solvedFlags.size} ${t("Flags", "Flag")} · ${state.progress.xp} XP) · ${t("Date:", "Tanggal:")} ${escapeHtml(todayDisplay)}
          </div>
          <div class="cert-actions">
            <button type="button" class="btn-primary" id="btn-download-cert">${t("DOWNLOAD CERTIFICATE (PNG)", "UNDUH SERTIFIKAT (PNG)")}</button>
            <button type="button" class="btn-outline accent-cobalt" id="btn-copy-badge">📋 ${t("COPY PROFILE BADGE MARKDOWN", "SALIN EMBED BADGE PROFIL")}</button>
            <button type="button" class="btn-outline danger" id="btn-wipe-progress">${
              confirmWipePending
                ? t("⚠ CLICK AGAIN TO CONFIRM FULL RESET", "⚠ KLIK SEKALI LAGI UNTUK KONFIRMASI RESET")
                : t("RESET ALL XP & PROGRESS", "RESET SELURUH XP & PROGRES")
            }</button>
          </div>
          <div id="badge-copy-note" class="flag-mask" style="margin-top:8px;"></div>
        </div>
      </section>
    </div>
  `;

  container.querySelector("#prof-save-name")?.addEventListener("click", () => {
    const input = container.querySelector("#prof-name-input") as HTMLInputElement;
    if (input.value.trim()) handlers.onRename(input.value.trim());
  });
  container.querySelector("#prof-name-input")?.addEventListener("keydown", (ev) => {
    if ((ev as KeyboardEvent).key === "Enter") {
      const input = ev.currentTarget as HTMLInputElement;
      if (input.value.trim()) handlers.onRename(input.value.trim());
    }
  });
  container.querySelector("#prof-back")?.addEventListener("click", handlers.onBackToDashboard);

  container.querySelector("#btn-download-cert")?.addEventListener("click", () => {
    downloadCertificatePng(state.progress.learner_name, rank, pct, state.progress.xp, solvedFlags.size, totalFlags, todayDisplay);
  });

  container.querySelector("#btn-copy-badge")?.addEventListener("click", () => {
    const md = `[![CyberPress v4.2](https://img.shields.io/badge/CyberPress-${encodeURIComponent(rank)}-${state.progress.xp}XP-004cff)](https://cyberpress-lab.pages.dev)`;
    try {
      void navigator.clipboard?.writeText(md);
    } catch {
      // ignore clipboard errors
    }
    const note = container.querySelector("#badge-copy-note");
    if (note) note.textContent = `${t("✓ Markdown badge copied:", "✓ Markdown badge tersalin:")} ${md}`;
  });

  container.querySelector("#btn-wipe-progress")?.addEventListener("click", () => {
    if (!confirmWipePending) {
      confirmWipePending = true;
      renderProfileView(container, state, handlers);
      window.setTimeout(() => {
        confirmWipePending = false;
      }, 6000);
      return;
    }
    confirmWipePending = false;
    handlers.onResetAllProgress();
  });
}

function buildHexRadarSvg(labels: string[], values: number[]): string {
  const cx = 175;
  const cy = 148;
  const maxR = 95;

  const pt = (idx: number, r: number): [number, number] => {
    const ang = -Math.PI / 2 + (idx * Math.PI * 2) / 6;
    return [cx + Math.cos(ang) * r, cy + Math.sin(ang) * r];
  };

  const rings = [0.33, 0.66, 1.0]
    .map((scale) => {
      const pts = [0, 1, 2, 3, 4, 5].map((i) => pt(i, maxR * scale).join(",")).join(" ");
      return `<polygon points="${pts}" fill="none" stroke="rgba(114,112,105,0.32)" stroke-width="1" />`;
    })
    .join("");

  const axes = [0, 1, 2, 3, 4, 5]
    .map((i) => {
      const [x, y] = pt(i, maxR);
      const [lx, ly] = pt(i, maxR + 24);
      return `
        <line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="rgba(114,112,105,0.28)" stroke-width="1" />
        <text x="${lx}" y="${ly + 4}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="9.5" fill="currentColor">${escapeHtml(labels[i])}</text>`;
    })
    .join("");

  const dataPts = values
    .map((v, i) => pt(i, (maxR * Math.max(12, Math.min(100, v))) / 100).join(","))
    .join(" ");

  return `
    <svg viewBox="0 0 350 295" class="radar-svg" role="img" aria-label="Skill Matrix Radar Chart">
      ${rings}
      ${axes}
      <polygon points="${dataPts}" fill="rgba(0, 76, 255, 0.22)" stroke="#004cff" stroke-width="2.5" />
      ${values
        .map((v, i) => {
          const [x, y] = pt(i, (maxR * Math.max(12, Math.min(100, v))) / 100);
          return `<circle cx="${x}" cy="${y}" r="4" fill="#dd2c1e" />`;
        })
        .join("")}
    </svg>`;
}

function downloadCertificatePng(
  name: string,
  rank: string,
  pct: number,
  xp: number,
  solved: number,
  total: number,
  dateStr: string
): void {
  const en = getLang() !== "id";
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 760;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = "#f6f4ea";
  ctx.fillRect(0, 0, 1200, 760);

  ctx.strokeStyle = "#121118";
  ctx.lineWidth = 8;
  ctx.strokeRect(32, 32, 1136, 696);
  ctx.strokeStyle = "#004cff";
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 48, 1104, 664);

  ctx.textAlign = "center";
  ctx.fillStyle = "#ff5206";
  ctx.font = "600 18px monospace";
  ctx.fillText("CYBERPRESS OPEN-SOURCE ACADEMY · 21 MODULES · RUST WASM v4.2", 600, 130);

  ctx.fillStyle = "#121118";
  ctx.font = "700 62px Georgia, serif";
  ctx.fillText(en ? "Certificate of Completion" : "Sertifikat Penyelesaian", 600, 220);

  ctx.fillStyle = "#4a4842";
  ctx.font = "22px Georgia, serif";
  ctx.fillText(
    en
      ? "Awarded for hands-on mastery in IT, 3D Hardware, Networking, Rust & Cybersecurity:"
      : "Diberikan kepada pembelajar mandiri IT, Hardware 3D, Jaringan, Rust & Cybersecurity:",
    600,
    290
  );

  ctx.fillStyle = "#dd2c1e";
  ctx.font = "italic 700 68px Georgia, serif";
  ctx.fillText(name, 600, 395);

  ctx.strokeStyle = "rgba(18,17,24,0.25)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(320, 425);
  ctx.lineTo(880, 425);
  ctx.stroke();

  ctx.fillStyle = "#121118";
  ctx.font = "600 22px monospace";
  ctx.fillText(`${en ? "RANK" : "PERINGKAT"}: ${rank.toUpperCase()}`, 600, 485);

  ctx.fillStyle = "#4a4842";
  ctx.font = "19px monospace";
  ctx.fillText(`${en ? "PROGRESS" : "PROGRES"}: ${pct}% (${solved}/${total} FLAG · ${xp} XP) · ${dateStr}`, 600, 535);

  ctx.fillStyle = "#0d5921";
  ctx.font = "600 16px monospace";
  ctx.fillText("VERIFIED LOCALLY BY CYBERPRESS RUST WASM ENGINE v4.2 · MIT OPEN-SOURCE", 600, 650);

  const a = document.createElement("a");
  a.href = canvas.toDataURL("image/png");
  a.download = `cyberpress-certificate-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
  a.click();
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeAttr(raw: string): string {
  return escapeHtml(raw).replace(/"/g, "&quot;");
}
