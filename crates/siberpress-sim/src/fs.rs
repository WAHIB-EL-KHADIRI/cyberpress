use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

/// In-memory virtual Linux filesystem for safe, zero-server browser terminal labs.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VirtualFs {
    cwd: String,
    dirs: Vec<String>,
    files: BTreeMap<String, String>,
}

impl Default for VirtualFs {
    fn default() -> Self {
        Self::new()
    }
}

impl VirtualFs {
    pub fn new() -> Self {
        let mut fs = Self {
            cwd: "/home/student".to_string(),
            dirs: vec![
                "/".to_string(),
                "/etc".to_string(),
                "/home".to_string(),
                "/home/student".to_string(),
                "/home/student/misi".to_string(),
                "/proc".to_string(),
                "/var".to_string(),
                "/var/log".to_string(),
            ],
            files: BTreeMap::new(),
        };

        fs.files.insert(
            "/home/student/README.txt".to_string(),
            "Selamat datang di SiberPress Virtual Linux Shell (berjalan 100% di Rust WASM).\n\
Ketik `help` untuk melihat daftar perintah.\n\
Cek folder `misi/` dengan perintah `ls misi` lalu baca isinya dengan `cat misi/briefing.txt`."
                .to_string(),
        );

        fs.files.insert(
            "/home/student/misi/briefing.txt".to_string(),
            "=== BRIEFING LAB MODUL 2 ===\n\
Target Lab Terisolasi: 10.10.2.50 (srv-app.local)\n\
1. Misi Red Team: Cari port SSH alternatif yang terbuka dengan `scan 10.10.2.50` lalu hubungkan pakai `nc 10.10.2.50 <port>`.\n\
2. Misi Blue Team: Cek firewall dengan `ufw status`. Buka port web 80/tcp (`ufw allow 80/tcp`) dan tutup Telnet berbahaya 23/tcp (`ufw deny 23/tcp`), lalu uji dengan `curl http://10.10.2.50:80`."
                .to_string(),
        );

        fs.files.insert(
            "/proc/cpuinfo".to_string(),
            "model name\t: Virtual Ryzen 7 Lab Core (WASM Sandbox)\n\
cpu cores\t: 8\n\
threads\t\t: 16\n\
note\t\t: CPU = Koki di dapur; mengeksekusi instruksi satu per satu sangat cepat."
                .to_string(),
        );

        fs.files.insert(
            "/proc/meminfo".to_string(),
            "MemTotal:       16384000 kB\n\
MemAvailable:   12480000 kB\n\
StackSize:          8192 kB (cepat, ukuran tetap, LIFO)\n\
HeapAlloc:       Dynamic (fleksibel, dikelola Ownership di Rust)\n\
StorageNVMe:   512000000 kB (permanen walau listrik mati)"
                .to_string(),
        );

        fs.files.insert(
            "/etc/hosts".to_string(),
            "127.0.0.1       localhost\n\
10.10.2.1       fw-gateway.local\n\
10.10.2.50      srv-app.local\n\
104.21.40.10    lab.siberpress.id"
                .to_string(),
        );

        fs.files.insert(
            "/var/log/firewall.log".to_string(),
            "[BOOT] SiberPress Firewall initialized (default policy: inspect)\n\
[WARN] Port 23/tcp (Telnet plaintext) currently ALLOW - security risk!\n\
[INFO] Port 80/tcp (HTTP) currently DENY - web service unreachable"
                .to_string(),
        );

        fs
    }

    pub fn cwd(&self) -> &str {
        &self.cwd
    }

    pub fn append_log(&mut self, line: &str) {
        let entry = self
            .files
            .entry("/var/log/firewall.log".to_string())
            .or_default();
        if !entry.is_empty() {
            entry.push('\n');
        }
        entry.push_str(line);
    }

    pub fn resolve_path(&self, raw: &str) -> String {
        let trimmed = raw.trim();
        let combined = if trimmed.is_empty() || trimmed == "~" {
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

        let mut parts: Vec<&str> = Vec::new();
        for seg in combined.split('/') {
            match seg {
                "" | "." => {}
                ".." => {
                    parts.pop();
                }
                other => parts.push(other),
            }
        }

        if parts.is_empty() {
            "/".to_string()
        } else {
            format!("/{}", parts.join("/"))
        }
    }

    pub fn cd(&mut self, target: &str) -> Result<String, String> {
        let resolved = self.resolve_path(target);
        if self.dirs.iter().any(|d| d == &resolved) {
            self.cwd = resolved.clone();
            Ok(resolved)
        } else if self.files.contains_key(&resolved) {
            Err(format!("cd: bukan direktori: {target}"))
        } else {
            Err(format!("cd: direktori tidak ditemukan: {target}"))
        }
    }

    pub fn ls(&self, target: Option<&str>) -> Result<Vec<String>, String> {
        let dir = match target {
            Some(t) if !t.trim().is_empty() => self.resolve_path(t),
            _ => self.cwd.clone(),
        };

        if self.files.contains_key(&dir) {
            let name = dir.rsplit('/').next().unwrap_or(&dir).to_string();
            return Ok(vec![name]);
        }

        if !self.dirs.iter().any(|d| d == &dir) {
            return Err(format!("ls: tidak dapat mengakses '{dir}': tidak ada"));
        }

        let prefix = if dir == "/" {
            "/".to_string()
        } else {
            format!("{dir}/")
        };

        let mut items: Vec<String> = Vec::new();

        for d in &self.dirs {
            if let Some(rest) = d.strip_prefix(&prefix)
                && !rest.is_empty()
                && !rest.contains('/')
            {
                items.push(format!("{rest}/"));
            }
        }

        for f in self.files.keys() {
            if let Some(rest) = f.strip_prefix(&prefix)
                && !rest.is_empty()
                && !rest.contains('/')
            {
                items.push(rest.to_string());
            }
        }

        items.sort();
        Ok(items)
    }

    pub fn cat(&self, target: &str) -> Result<String, String> {
        let resolved = self.resolve_path(target);
        if let Some(content) = self.files.get(&resolved) {
            Ok(content.clone())
        } else if self.dirs.iter().any(|d| d == &resolved) {
            Err(format!("cat: {target}: adalah direktori"))
        } else {
            Err(format!("cat: {target}: file tidak ditemukan"))
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn resolves_relative_and_parent_paths() {
        let mut fs = VirtualFs::new();
        assert_eq!(fs.cwd(), "/home/student");
        assert!(fs.ls(None).unwrap().contains(&"README.txt".to_string()));
        fs.cd("misi").unwrap();
        assert_eq!(fs.cwd(), "/home/student/misi");
        assert!(fs.cat("briefing.txt").unwrap().contains("10.10.2.50"));
        fs.cd("..").unwrap();
        assert_eq!(fs.cwd(), "/home/student");
    }
}
