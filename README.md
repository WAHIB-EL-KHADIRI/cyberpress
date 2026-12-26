# SiberPress v1.0 (Private Study Edition)

Platform web belajar **IT, Hardware 3D, Jaringan, Linux, Rust, WebAssembly, & Cybersecurity** berbahasa Indonesia — **100% gratis tanpa limit jam harian**, berestetika editorial (*Newsreader* Roman + *Italic* & *IBM Plex Mono*), dengan seluruh otak simulasi berjalan di **Rust -> WebAssembly (`WASM`)** di browser.

## Fitur Utama v1.0
- **Kurikulum Penuh 21 Modul (`Modul 0` s.d. `Modul 20` dalam 6 Tingkat)** + **Peta Skill Tree** & Peringkat XP.
- **Otak Simulasi 100% Pure Rust -> WASM (`crates/siberpress-sim` + `crates/siberpress-wasm`, `unsafe_code = "forbid"`):**
  - Virtual Linux Shell (`ls -la`, `cd`, `cat`, `mkdir`, `touch`, `cp`, `mv`, `rm`, `chmod`, `find`, `grep`, `ps`, `kill`, `sudo -l`, pipe `|`, redirect `>`/`>>`, `&&`)
  - Simulated Virtual Network (`nslookup`, `dig`, `ping`, `scan`/`nmap`, `nc`, `curl -v`, `ws`, `tcpdump`, `ss`, `ufw` ingress & anti-crypto-mining egress)
  - Dev, Rust, SQL & Security Labs (`inspect`, `git`, `python3`, `cargo`, `wasm-pack`, `sql`, `hash sha256/argon2`, `base64`, `sqli-test`, `xss-test`, `idor-test`, `patch`, `docker-audit`, `firecracker`, `local-runner`, `deploy-check`)
- **Lab 3D Interaktif Multi-Alat (`Three.js` WebGL):**
  1. Rakit PC Desktop (Ryzen 7 + DDR5 + GPU + PSU)
  2. Rakit Jaringan Kantor (ISP Fiber -> Router -> Firewall -> Switch)
  3. Server Rack Data Center 4U (UPS + NAS + Server 1U Rust + Patch Panel)
  4. Lab Forensik Disk & USB (Evidence SSD + Hardware Write-Blocker + Imaging Dock)
- **Visualisasi Topologi 2D Interaktif** (*drag-and-drop* + animasi paket **Hijau / Merah / Kuning** real-time) + **`xterm.js`**.
- **Custom Lab Builder:** Rancang topologi, aturan port, & flag sendiri lalu jalankan langsung di Rust WASM atau ekspor/impor JSON.
- **Auto-Save (`localStorage`) + Ekspor/Impor JSON + Dark/Paper Mode + Split View Responsif**.

## Verifikasi CI (100% di Cloud GitHub Actions)
- `cargo fmt --all -- --check`
- `cargo clippy --workspace --all-targets -- -D warnings`
- `cargo test -p siberpress-sim --verbose` (memverifikasi seluruh 21 modul & 26 flag!)
- `wasm-pack build --target web --release` + `tsc --noEmit` + `vite build`
