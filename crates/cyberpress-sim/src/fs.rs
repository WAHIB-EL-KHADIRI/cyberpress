//! Pure-Rust writable virtual Linux filesystem for CyberPress v1.0.
//! Supports directories, hidden dotfiles, permissions (`chmod`), pipes (`grep`),
//! redirects (`>`, `>>`), `find`, `cp`, `mv`, `rm`, and pre-seeded lab files across Tiers 1-6.

use std::collections::{BTreeMap, BTreeSet};

#[derive(Debug, Clone)]
pub struct VFile {
    pub content: String,
    pub perms: String,
}

#[derive(Debug, Clone)]
pub struct VirtualFs {
    pub cwd: String,
    dirs: BTreeSet<String>,
    files: BTreeMap<String, VFile>,
}

impl Default for VirtualFs {
    fn default() -> Self {
        Self::new()
    }
}

impl VirtualFs {
    pub fn new() -> Self {
        let mut dirs = BTreeSet::new();
        for d in [
            "/",
            "/home",
            "/home/student",
            "/home/student/misi",
            "/home/student/scripts",
            "/home/student/project",
            "/home/student/project/src",
            "/home/student/web",
            "/etc",
            "/etc/ufw",
            "/etc/sudoers.d",
            "/proc",
            "/var",
            "/var/log",
            "/srv",
            "/srv/web",
            "/opt",
            "/opt/cyberpress",
        ] {
            dirs.insert(d.to_string());
        }

        let mut files = BTreeMap::new();
        let mut add = |path: &str, perms: &str, content: &str| {
            files.insert(
                path.to_string(),
                VFile {
                    content: content.to_string(),
                    perms: perms.to_string(),
                },
            );
        };

        add(
            "/home/student/README.txt",
            "-rw-r--r--",
            "Selamat datang di CyberPress v1.0 (Rust -> WebAssembly Sandbox)!\n\
             Seluruh 21 Modul (Modul 0 s.d. Modul 20) berjalan 100% lokal di browser.\n\
             0 biaya server, 0 limit jam harian, 100% legal & terisolasi.\n\
             Ketik `help` untuk melihat semua perintah, atau klik chip eksperimen di panel kiri.",
        );

        add(
            "/home/student/misi/briefing.txt",
            "-rw-r--r--",
            "=== BRIEFING LAB JARINGAN (MODUL 2) ===\n\
             Target Lab Legal: srv-app.local (10.10.2.50)\n\
             1. RED TEAM : Pindai port terbuka dengan `scan 10.10.2.50` lalu ketuk port SSH alternatif.\n\
             2. BLUE TEAM: Tutup pintu Telnet berbahaya (`ufw deny 23/tcp`), buka web (`ufw allow 80/tcp`),\n\
                lalu uji dengan `curl http://srv-app.local`.",
        );

        add(
            "/home/student/.secret_note",
            "-rw-------",
            "# File Tersembunyi Linux (Modul 5)\n\
             Selamat! Kamu menemukan file dotfile dengan `ls -la` atau `find`.\n\
             STATUS=OK\n\
             SECRET_TOKEN=FLAG{LINUX_SHELL_PIPE_MASTER}",
        );

        add(
            "/home/student/scripts/audit.py",
            "-rwxr-xr-x",
            "#!/usr/bin/env python3\n\
             # Skrip Otomatisasi Audit Log SSH (Modul 8)\n\
             from collections import Counter\n\n\
             with open('/var/log/auth.log') as f:\n\
                 ips = [line.split()[-1] for line in f if 'FAILED' in line]\n\
             top_ip, count = Counter(ips).most_common(1)[0]\n\
             print(f'Attacker IP: {top_ip} ({count} percobaan gagal)')",
        );

        add(
            "/home/student/project/Cargo.toml",
            "-rw-r--r--",
            "[package]\n\
             name = \"cyberpress-demo\"\n\
             version = \"0.1.0\"\n\
             edition = \"2024\"\n\n\
             [dependencies]\n\
             tokio = { version = \"1\", features = [\"full\"] }",
        );

        add(
            "/home/student/project/src/main.rs",
            "-rw-r--r--",
            "fn main() {\n\
                 let pesan = String::from(\"Halo Rust Ownership!\");\n\
                 cetak_pinjam(&pesan); // Borrowing (&) menjaga ownership tetap aman\n\
                 println!(\"{pesan}\");\n\
             }\n\n\
             fn cetak_pinjam(s: &str) {\n\
                 println!(\"Meminjam: {s}\");\n\
             }",
        );

        add(
            "/home/student/web/index.html",
            "-rw-r--r--",
            "<!DOCTYPE html>\n\
             <html lang=\"id\">\n\
             <main class=\"split-view\">\n\
               <section aria-label=\"Materi\">Editorial Newsreader</section>\n\
               <section aria-label=\"Lab\">xterm.js + Rust WASM</section>\n\
             </main>\n\
             </html>",
        );

        add(
            "/home/student/web/app.ts",
            "-rw-r--r--",
            "export async function loadModule(id: string) {\n\
               const res = await fetch(`/api/modules/${id}`);\n\
               return res.json();\n\
             }",
        );

        add(
            "/etc/hosts",
            "-rw-r--r--",
            "127.0.0.1       localhost\n\
             10.10.2.10      laptop-student.local\n\
             10.10.2.1       fw-gateway.local\n\
             10.10.2.50      srv-app.local\n\
             104.21.40.10    lab.cyberpress.dev",
        );

        add(
            "/etc/resolv.conf",
            "-rw-r--r--",
            "nameserver 1.1.1.1\n\
             nameserver 8.8.8.8",
        );

        add(
            "/etc/ufw/ufw.conf",
            "-rw-r--r--",
            "ENABLED=yes\n\
             DEFAULT_INPUT_POLICY=DROP\n\
             DEFAULT_OUTPUT_POLICY=ALLOW",
        );

        add(
            "/etc/sudoers.d/student",
            "-r--r-----",
            "# Audit PrivEsc (Modul 18)\n\
             student ALL=(root) NOPASSWD: /usr/bin/systemctl status cyberpress",
        );

        add(
            "/proc/cpuinfo",
            "-r--r--r--",
            "processor       : 0..15\n\
             model name      : AMD Ryzen 7 7735HS (8C/16T Virtual Lab)\n\
             cache size      : 16384 KB\n\
             stack_example   : i32, bool, [u8; 4] -> cepat & ukuran tetap (LIFO)\n\
             heap_example    : String, Vec<T> -> dinamis via allocator & Ownership Rust\n\
             lab_flag        : FLAG{CPU_RAM_STACK_HEAP}",
        );

        add(
            "/proc/meminfo",
            "-r--r--r--",
            "MemTotal:       16384000 kB\n\
             MemAvailable:   11842000 kB\n\
             KernelMode:     Protected Ring 0 (Isolasi proses & container namespaces)",
        );

        add(
            "/var/log/firewall.log",
            "-rw-r--r--",
            "[2026-12-26 20:00:01] UFW INIT: Default incoming DENY, outgoing ALLOW\n\
             [2026-12-26 20:01:12] IDS ALERT: Port 23/tcp (telnet plaintext) masih terbuka!\n\
             [2026-12-26 20:02:05] WARN: Port 80/tcp (http) diblokir tidak sengaja oleh admin.",
        );

        add(
            "/var/log/auth.log",
            "-rw-r--r--",
            "Dec 26 20:10:01 srv-app sshd[412]: FAILED password for root from 203.0.113.42\n\
             Dec 26 20:10:03 srv-app sshd[413]: FAILED password for admin from 203.0.113.42\n\
             Dec 26 20:10:05 srv-app sshd[414]: FAILED password for ubuntu from 203.0.113.42\n\
             Dec 26 20:10:09 srv-app sshd[415]: ACCEPTED publickey for student from 10.10.2.10\n\
             Dec 26 20:10:12 srv-app sshd[416]: FAILED password for root from 203.0.113.42",
        );

        add(
            "/var/log/nginx-access.log",
            "-rw-r--r--",
            "10.10.2.10 - GET / HTTP/2 200 1020\n\
             10.10.2.10 - GET /old-page HTTP/2 301 0\n\
             10.10.2.10 - GET /admin HTTP/2 403 184\n\
             10.10.2.10 - GET /tidak-ada HTTP/2 404 92\n\
             10.10.2.10 - POST /api/login HTTP/2 200 412",
        );

        add(
            "/srv/web/app_axum.rs",
            "-rw-r--r--",
            "// Contoh kode lab OWASP Top 10 (Modul 17) — sengaja rentan sebelum dipatch!\n\
             // 1) SQLi : format!(\"SELECT * FROM users WHERE name = '{}'\", input)\n\
             //    Fix  : sqlx::query!(\"SELECT * FROM users WHERE name = $1\", input)\n\
             // 2) XSS  : Html(format!(\"<p>Halo {}</p>\", user_bio)) -> butuh HTML escaping\n\
             // 3) IDOR : GET /api/invoice/:id tanpa cek `invoice.owner_id == session.user_id`",
        );

        add(
            "/opt/cyberpress/Dockerfile",
            "-rw-r--r--",
            "FROM rust:1.88-slim AS builder\n\
             # Audit Keamanan Container (Modul 18):\n\
             # Pastikan dijalankan dengan: --cap-drop ALL --read-only --memory 256m\n\
             # dan Egress Firewall untuk memblokir port crypto-mining (3333/tcp)!",
        );

        add(
            "/opt/cyberpress/curriculum.toml",
            "-rw-r--r--",
            "[platform]\n\
             name = \"CyberPress\"\n\
             version = \"1.0.0\"\n\
             modules_total = 21\n\
             tiers = 6\n\
             cost_server_mvp = \"Rp 0 (100% Rust -> WASM di browser)\"\n\
             reverse_proxy = \"Cloudflare Edge HTTPS / Caddy\"",
        );

        Self {
            cwd: "/home/student".to_string(),
            dirs,
            files,
        }
    }

    pub fn resolve_path(&self, raw: &str) -> String {
        let trimmed = raw.trim();
        let expanded = if trimmed == "~" {
            "/home/student".to_string()
        } else if let Some(rest) = trimmed.strip_prefix("~/") {
            format!("/home/student/{rest}")
        } else if trimmed.starts_with('/') {
            trimmed.to_string()
        } else if self.cwd == "/" {
            format!("/{trimmed}")
        } else {
            format!("{}/{trimmed}", self.cwd)
        };

        let mut stack: Vec<&str> = Vec::new();
        for seg in expanded.split('/') {
            match seg {
                "" | "." => {}
                ".." => {
                    stack.pop();
                }
                other => stack.push(other),
            }
        }
        if stack.is_empty() {
            "/".to_string()
        } else {
            format!("/{}", stack.join("/"))
        }
    }

    pub fn change_dir(&mut self, target: &str) -> Result<String, String> {
        let resolved = self.resolve_path(target);
        if self.dirs.contains(&resolved) {
            self.cwd = resolved.clone();
            Ok(resolved)
        } else {
            Err(format!("cd: direktori tidak ditemukan: {target}"))
        }
    }

    pub fn list_dir(
        &self,
        target: Option<&str>,
        show_all: bool,
        long_fmt: bool,
    ) -> Result<String, String> {
        let dir = match target {
            Some(p) => self.resolve_path(p),
            None => self.cwd.clone(),
        };

        if !self.dirs.contains(&dir) {
            if let Some(f) = self.files.get(&dir) {
                let name = dir.rsplit('/').next().unwrap_or(&dir);
                return Ok(if long_fmt {
                    format!("{} {:>5} {}", f.perms, f.content.len(), name)
                } else {
                    name.to_string()
                });
            }
            return Err(format!(
                "ls: tidak dapat mengakses '{dir}': tidak ditemukan"
            ));
        }

        let prefix = if dir == "/" {
            "/".to_string()
        } else {
            format!("{dir}/")
        };

        let mut entries: Vec<(String, bool, String, usize)> = Vec::new();

        for d in &self.dirs {
            if let Some(rest) = d.strip_prefix(&prefix)
                && !rest.is_empty()
                && !rest.contains('/')
                && (show_all || !rest.starts_with('.'))
            {
                entries.push((format!("{rest}/"), true, "drwxr-xr-x".to_string(), 4096));
            }
        }

        for (path, f) in &self.files {
            if let Some(rest) = path.strip_prefix(&prefix)
                && !rest.is_empty()
                && !rest.contains('/')
                && (show_all || !rest.starts_with('.'))
            {
                entries.push((rest.to_string(), false, f.perms.clone(), f.content.len()));
            }
        }

        entries.sort_by(|a, b| a.0.cmp(&b.0));

        if entries.is_empty() {
            return Ok("(kosong)".to_string());
        }

        if long_fmt {
            let lines: Vec<String> = entries
                .into_iter()
                .map(|(name, _, perms, sz)| format!("{perms} student student {sz:>5} {name}"))
                .collect();
            Ok(lines.join("\n"))
        } else {
            let names: Vec<String> = entries.into_iter().map(|(name, _, _, _)| name).collect();
            Ok(names.join("  "))
        }
    }

    pub fn read_file(&self, target: &str) -> Result<&str, String> {
        let resolved = self.resolve_path(target);
        self.files
            .get(&resolved)
            .map(|f| f.content.as_str())
            .ok_or_else(|| format!("cat: {target}: file tidak ditemukan"))
    }

    pub fn write_file(&mut self, target: &str, content: String) -> Result<String, String> {
        let resolved = self.resolve_path(target);
        let parent = parent_dir(&resolved);
        if !self.dirs.contains(&parent) {
            return Err(format!("Direktori induk tidak ditemukan: {parent}"));
        }
        let perms = self
            .files
            .get(&resolved)
            .map(|f| f.perms.clone())
            .unwrap_or_else(|| "-rw-r--r--".to_string());
        self.files
            .insert(resolved.clone(), VFile { content, perms });
        Ok(resolved)
    }

    pub fn append_file(&mut self, target: &str, extra: &str) -> Result<String, String> {
        let resolved = self.resolve_path(target);
        if let Some(entry) = self.files.get_mut(&resolved) {
            if !entry.content.is_empty() && !entry.content.ends_with('\n') {
                entry.content.push('\n');
            }
            entry.content.push_str(extra);
            Ok(resolved)
        } else {
            self.write_file(target, extra.to_string())
        }
    }

    pub fn make_dir(&mut self, target: &str) -> Result<String, String> {
        let resolved = self.resolve_path(target);
        let parent = parent_dir(&resolved);
        if !self.dirs.contains(&parent) {
            return Err(format!("mkdir: direktori induk '{parent}' belum ada"));
        }
        self.dirs.insert(resolved.clone());
        Ok(format!("Direktori dibuat: {resolved}"))
    }

    pub fn copy_file(&mut self, src: &str, dst: &str) -> Result<String, String> {
        let src_path = self.resolve_path(src);
        let mut dst_path = self.resolve_path(dst);
        let file = self
            .files
            .get(&src_path)
            .cloned()
            .ok_or_else(|| format!("cp: file sumber tidak ditemukan: {src}"))?;
        if self.dirs.contains(&dst_path) {
            let name = src_path.rsplit('/').next().unwrap_or("copy");
            dst_path = if dst_path == "/" {
                format!("/{name}")
            } else {
                format!("{dst_path}/{name}")
            };
        }
        let parent = parent_dir(&dst_path);
        if !self.dirs.contains(&parent) {
            return Err(format!("cp: direktori tujuan tidak ditemukan: {parent}"));
        }
        self.files.insert(dst_path.clone(), file);
        Ok(format!("Disalin: {src_path} -> {dst_path}"))
    }

    pub fn move_file(&mut self, src: &str, dst: &str) -> Result<String, String> {
        let msg = self.copy_file(src, dst)?;
        let src_path = self.resolve_path(src);
        self.files.remove(&src_path);
        Ok(msg.replace("Disalin:", "Dipindahkan:"))
    }

    pub fn remove_file(&mut self, target: &str) -> Result<String, String> {
        let resolved = self.resolve_path(target);
        if self.files.remove(&resolved).is_some() {
            Ok(format!("File dihapus: {resolved}"))
        } else {
            Err(format!("rm: file tidak ditemukan: {target}"))
        }
    }

    pub fn chmod(&mut self, mode: &str, target: &str) -> Result<String, String> {
        let resolved = self.resolve_path(target);
        let Some(f) = self.files.get_mut(&resolved) else {
            return Err(format!("chmod: file tidak ditemukan: {target}"));
        };
        let perms = match mode {
            "+x" | "755" => "-rwxr-xr-x",
            "600" => "-rw-------",
            "644" => "-rw-r--r--",
            "700" => "-rwx------",
            "777" => "-rwxrwxrwx",
            _ => {
                return Err(format!(
                    "chmod: mode '{mode}' belum didukung di sandbox (coba +x, 600, 644, 700, 755)"
                ));
            }
        };
        f.perms = perms.to_string();
        Ok(format!("Izin {resolved} diubah menjadi {perms} ({mode})"))
    }

    pub fn find_files(&self, root: &str, needle: &str) -> Vec<String> {
        let base = self.resolve_path(root);
        let lower = needle.to_lowercase();
        let mut out = Vec::new();
        for path in self.files.keys() {
            let in_scope = base == "/" || path == &base || path.starts_with(&format!("{base}/"));
            if in_scope && path.to_lowercase().contains(&lower) {
                out.push(path.clone());
            }
        }
        out
    }

    pub fn append_log(&mut self, line: &str) {
        let _ = self.append_file("/var/log/firewall.log", line);
    }
}

fn parent_dir(path: &str) -> String {
    if path == "/" {
        return "/".to_string();
    }
    match path.rfind('/') {
        Some(0) | None => "/".to_string(),
        Some(idx) => path[..idx].to_string(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn resolves_paths_and_supports_write_chmod_find() {
        let mut fs = VirtualFs::new();
        assert_eq!(fs.resolve_path("../student/./misi"), "/home/student/misi");
        assert!(fs.make_dir("latihan").is_ok());
        assert!(fs.write_file("latihan/halo.sh", "echo ok".into()).is_ok());
        assert!(fs.chmod("+x", "latihan/halo.sh").is_ok());
        let found = fs.find_files("/home/student", "secret");
        assert!(found.iter().any(|p| p.ends_with(".secret_note")));
    }
}
