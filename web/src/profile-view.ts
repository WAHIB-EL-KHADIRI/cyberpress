import { computeStreakDays, toLocalIsoDate } from "./dashboard-view";
import { getRankTitle } from "./skill-tree";
import type { UiStateSnapshot } from "./types";

export interface ProfileHandlers {
  onRename: (name: string) => void;
  onResetAllProgress: () => void;
  onBackToDashboard: () => void;
}

export function renderProfileView(
  container: HTMLElement,
  state: UiStateSnapshot,
  handlers: ProfileHandlers
): void {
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
    { label: "Atur nama pembelajar untuk sertifikat", done: state.progress.learner_name.trim().length > 0 },
    { label: "Jawab minimal 1 Kuis / Soal View Site dengan benar", done: solvedQuizzes.size + state.progress.solved_guided.length >= 1 },
    { label: "Buka Flag pertama di Terminal / View Site WASM", done: solvedFlags.size >= 1 },
    { label: "Rakit & Boot minimal 1 Lab 3D Cold Boot (7+3)", done: hwDone }
  ];
  const readyPct = Math.round((checklist.filter((c) => c.done).length / checklist.length) * 100);

  // 16-week (112 days) GitHub/TryHackMe activity heatmap
  const cells: string[] = [];
  const d = new Date();
  d.setDate(d.getDate() - 111);
  for (let i = 0; i < 112; i++) {
    const iso = toLocalIsoDate(d);
    const cnt = state.progress.activity_dates[iso] ?? 0;
    const lvl = cnt === 0 ? 0 : cnt < 2 ? 1 : cnt < 5 ? 2 : 3;
    cells.push(`<span class="hm-cell lvl-${lvl}" title="${iso}: ${cnt} aksi belajar"></span>`);
    d.setDate(d.getDate() + 1);
  }

  // Skill Matrix per Tier 1..6 + Hexagonal SVG Radar scores!
  const axisLabels = [
    "Fondasi & DNS",
    "Linux & Python",
    "Frontend & 3D",
    "Rust & WASM",
    "Cyber & SOC",
    "AI & Arsitektur"
  ];
  const tierPcts: number[] = [];

  const tierMatrixHtml = [1, 2, 3, 4, 5, 6]
    .map((t) => {
      const mods = state.modules.filter((m) => m.tier_num === t);
      const tFlags = mods.reduce((a, m) => a + m.flags.length, 0);
      const tDone = mods.reduce(
        (a, m) => a + m.flags.filter((f) => solvedFlags.has(f.id)).length,
        0
      );
      const tPct = tFlags > 0 ? Math.round((tDone / tFlags) * 100) : 0;
      tierPcts.push(Math.max(14, tPct));
      const name = mods[0]?.tier ?? `Tingkat ${t}`;
      return `
        <div class="skill-row">
          <div class="skill-row-top">
            <span>${escapeHtml(name)}</span>
            <strong>${tPct}% (${tDone}/${tFlags} Flag)</strong>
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

  const todayDisplay = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });

  container.innerHTML = `
    <div class="profile-shell">
      <div class="profile-header">
        <div>
          <span class="tier-kicker">PROFIL PEMBELAJAR, SKILL RADAR &amp; SERTIFIKAT v4.0</span>
          <h1>${escapeHtml(state.progress.learner_name)} — <em>${escapeHtml(rank)}</em></h1>
          <p class="article-subtitle">🔥 Streak ${streak} hari · ❄ ${state.progress.streak_freezes} Freeze · ${state.progress.xp} XP · ${solvedFlags.size}/43 Flag · ${solvedQuizzes.size + state.progress.solved_guided.length} Soal Tuntas</p>
        </div>
        <div class="profile-name-box">
          <input type="text" id="prof-name-input" value="${escapeAttr(state.progress.learner_name)}" placeholder="Nama di sertifikat" maxlength="40" />
          <button type="button" class="btn-primary" id="prof-save-name">SIMPAN NAMA</button>
          <button type="button" class="btn-outline" id="prof-back">← DASHBOARD</button>
        </div>
      </div>

      <div class="profile-grid">
        <section class="side-card">
          <div class="side-card-head">
            <span>KESIAPAN PROFIL</span>
            <strong>${readyPct}% SIAP</strong>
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
            <span>HEATMAP AKTIVITAS (16 MINGGU)</span>
            <span>AUTO-SAVE LOKAL</span>
          </div>
          <div class="hm-full-grid">${cells.join("")}</div>
          <div class="hm-legend">
            <span>Sepi</span>
            <span class="hm-cell lvl-0"></span>
            <span class="hm-cell lvl-1"></span>
            <span class="hm-cell lvl-2"></span>
            <span class="hm-cell lvl-3"></span>
            <span>Aktif</span>
          </div>
        </section>
      </div>

      <section class="side-card">
        <div class="side-card-head">
          <span>SKILL MATRIX RADAR HEKSAGONAL (6 PILAR KOMPETENSI)</span>
          <span>KURIKULUM MODUL 0 — MODUL 20</span>
        </div>
        <div class="radar-split">
          <div class="radar-svg-wrap">${radarSvg}</div>
          <div class="skill-matrix">${tierMatrixHtml}</div>
        </div>
      </section>

      <section class="side-card">
        <div class="side-card-head">
          <span>KOLEKSI BADGES (${state.badges.filter((b) => b.unlocked).length}/${state.badges.length})</span>
          <span>BUKA DENGAN MENYELESAIKAN MODUL &amp; LAB 3D</span>
        </div>
        <div class="badges-grid">${badgesHtml}</div>
      </section>

      <section class="cert-card">
        <div class="cert-border">
          <div class="cert-kicker">SIBERPRESS EDITORIAL ACADEMY · RUST WASM v4.0 EDITION</div>
          <h2 class="cert-title">Sertifikat <em>Penyelesaian</em></h2>
          <p class="cert-sub">Diberikan sebagai bukti dedikasi belajar mandiri IT, Hardware 3D, Jaringan, Linux, Rust, &amp; Cybersecurity kepada:</p>
          <div class="cert-name">${escapeHtml(state.progress.learner_name)}</div>
          <div class="cert-meta">
            Peringkat: <strong>${escapeHtml(rank)}</strong> · Progres: <strong>${pct}%</strong> (${solvedFlags.size} Flag · ${state.progress.xp} XP) · Tanggal: ${escapeHtml(todayDisplay)}
          </div>
          <div class="cert-actions">
            <button type="button" class="btn-primary" id="btn-download-cert">UNDUH SERTIFIKAT (PNG)</button>
            <button type="button" class="btn-outline accent-cobalt" id="btn-copy-badge">📋 SALIN EMBED BADGE PROFIL</button>
            <button type="button" class="btn-outline danger" id="btn-wipe-progress">RESET SELURUH XP &amp; PROGRES</button>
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
  container.querySelector("#prof-back")?.addEventListener("click", handlers.onBackToDashboard);

  container.querySelector("#btn-download-cert")?.addEventListener("click", () => {
    downloadCertificatePng(state.progress.learner_name, rank, pct, state.progress.xp, solvedFlags.size, totalFlags, todayDisplay);
  });

  container.querySelector("#btn-copy-badge")?.addEventListener("click", () => {
    const md = `[![SiberPress v4.0](https://img.shields.io/badge/SiberPress-${encodeURIComponent(rank)}-${state.progress.xp}XP-004cff)](https://siberpress-lab.pages.dev)`;
    try {
      void navigator.clipboard?.writeText(md);
    } catch {
      // ignore clipboard errors
    }
    const note = container.querySelector("#badge-copy-note");
    if (note) note.textContent = `✓ Markdown badge tersalin: ${md}`;
  });

  container.querySelector("#btn-wipe-progress")?.addEventListener("click", () => {
    if (window.confirm("Yakin ingin mereset seluruh XP, Flag, Kuis, & Streak kembali ke 0?")) {
      handlers.onResetAllProgress();
    }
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
  ctx.fillText("SIBERPRESS EDITORIAL ACADEMY · 21 MODUL · RUST WASM v4.0", 600, 130);

  ctx.fillStyle = "#121118";
  ctx.font = "700 62px Georgia, serif";
  ctx.fillText("Sertifikat Penyelesaian", 600, 220);

  ctx.fillStyle = "#4a4842";
  ctx.font = "22px Georgia, serif";
  ctx.fillText("Diberikan kepada pembelajar mandiri IT, Hardware 3D, Jaringan, Rust & Cybersecurity:", 600, 290);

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
  ctx.fillText(`PERINGKAT: ${rank.toUpperCase()}`, 600, 485);

  ctx.fillStyle = "#4a4842";
  ctx.font = "19px monospace";
  ctx.fillText(`PROGRES: ${pct}% (${solved}/${total} FLAG · ${xp} XP) · ${dateStr}`, 600, 535);

  ctx.fillStyle = "#0d5921";
  ctx.font = "600 16px monospace";
  ctx.fillText("VERIFIED LOCALLY BY SIBERPRESS RUST WASM ENGINE v4.0", 600, 650);

  const a = document.createElement("a");
  a.href = canvas.toDataURL("image/png");
  a.download = `sertifikat-siberpress-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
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
