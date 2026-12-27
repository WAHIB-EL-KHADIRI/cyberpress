# Contributing to CyberPress

Thank you for your interest in contributing to **CyberPress** — an open-source, zero-limit interactive IT, 3D Hardware, Networking, Linux, Rust WASM, and Cybersecurity Academy!

Whether you fix a typo, improve 3D hardware models, add a new language translation, design a new SOC/CTF scenario, or optimize our Rust WASM engine, **every contribution is welcome**.

> **Kontributor Indonesia:** Kontribusi dari komunitas Indonesia juga sangat disambut! Kamu bisa membantu menyempurnakan terjemahan Bahasa Indonesia, menambah skenario lab baru, atau melaporkan bug lewat tab **Issues**.

---

## Volunteer & Non-Commercial Policy

> **100% Volunteer Open-Source (No Paid Bounties):** CyberPress is a free, non-commercial, community-driven educational project released under the MIT License. All contributions are **strictly voluntary and unpaid** — we do not offer paid bounties, fixed-price commissions, or cryptocurrency/cash compensation. Please do not post paid service pitches or commercial solicitations in Issues or Pull Requests.
>
> *(Bahasa Indonesia: CyberPress adalah proyek open-source edukasi yang 100% gratis dan bersifat **sukarela tanpa bayaran/bounty**. Penawaran jasa berbayar atau promosi komersial tidak diterima.)*

---

## Ways to Contribute

- **Browse the Public Roadmap:** Track planned releases (4.3 -> 5.0) on the **[CyberPress Public Roadmap](https://github.com/users/wwerrss/projects/2)**.
- **Fix Bugs & Polish UI:** Check open issues labeled [good first issue](https://github.com/wwerrss/cyberpress/labels/good%20first%20issue) or [help wanted](https://github.com/wwerrss/cyberpress/labels/help%20wanted).
- **Add Translations (i18n):** Help expand `web/src/i18n.ts` and localization bundles beyond English and Indonesian!
- **Design New Labs & Scenarios:** Add new SOC triage alerts, Threat Hunting timelines, Tabletop exercises, CTF challenges, or 3D Cold Boot hardware scenarios inside `crates/cyberpress-sim/src/`.
- **Improve Accessibility & Mobile UX:** Enhance keyboard navigation, screen-reader labels, and small-screen layouts.

---

## Project Architecture

```text
cyberpress/
├── crates/
│   ├── cyberpress-sim/    # Pure Rust simulation engine (#![forbid(unsafe_code)])
│   │                      # Virtual FS, Shell, Network, 21 Modules, 3D Hardware Rules,
│   │                      # 6 Interactive View Sites, Echo Mentor, SOC/CTF/AI Agent
│   └── cyberpress-wasm/   # wasm-bindgen bridge compiling cyberpress-sim -> .wasm
└── web/                   # Editorial UI (Vite + TypeScript + xterm.js + Three.js + SVG)
```

---

## Local Development Setup

### Prerequisites
- **Rust** (1.88+ with `wasm32-unknown-unknown` target): `rustup target add wasm32-unknown-unknown`
- **`wasm-pack`**: `cargo install wasm-pack`
- **Node.js** (20+ / 22+ recommended)

### Running Locally

```bash
# 1. Fork the repository on GitHub, then clone your fork
git clone https://github.com/<your-username>/cyberpress.git
cd cyberpress

# 2. Create a focused feature/fix branch
git checkout -b feat/your-improvement

# 3. Verify Rust formatting, Clippy, and unit tests
cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test -p cyberpress-sim

# 4. Compile Rust -> WebAssembly
wasm-pack build crates/cyberpress-wasm --target web --release --out-dir ../../web/src/wasm-pkg

# 5. Install frontend deps & run the dev server
cd web
npm install
npm run dev
```

---

## Quality & Safety Standards

All Pull Requests are automatically verified by GitHub Actions CI. Before opening a PR, please ensure:

1. **Zero `unsafe` Rust:** The workspace enforces `#![forbid(unsafe_code)]`.
2. **Clean Formatting & Zero Warnings:**
   - `cargo fmt --all -- --check` passes cleanly.
   - `cargo clippy --workspace --all-targets -- -D warnings` produces 0 warnings.
   - `cargo test -p cyberpress-sim` passes all unit tests.
   - `cd web && npx tsc --noEmit && npm run build` succeeds with 0 errors.
3. **100% Isolated & Legal Simulations:** Never add code that scans external networks, sends telemetry/data to third-party servers, or executes real exploit payloads outside our deterministic WASM sandbox.
4. **Bilingual Parity:** When adding new UI labels, wrap strings with `t("English", "Bahasa Indonesia")` from `web/src/i18n.ts` (English default).
5. **No Secrets:** Never commit API keys, tokens, or personal credentials.

---

## Submitting a Pull Request

1. Push your branch to your fork: `git push origin feat/your-improvement`
2. Open a Pull Request against `wwerrss/cyberpress` (`main`) and complete the PR checklist.
3. Wait for all CI checks to turn green and respond to any review feedback.

By contributing to CyberPress, you agree that your contributions will be licensed under the project's [MIT License](LICENSE).
