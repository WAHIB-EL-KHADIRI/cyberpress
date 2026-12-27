//! Virtual Linux, Networking, Git, Python, Rust, SQL, Crypto, OWASP & DevOps command shell.
//! Supports `&&` command chaining, `|` pipes (`grep`, `head`, `tail`, `wc`),
//! and `>` / `>>` file redirects — 100% safe pure Rust compiled to WebAssembly.

use serde::{Deserialize, Serialize};

use crate::LabSession;
use crate::labs::{
    handle_cargo, handle_crypto, handle_git, handle_owasp, handle_sql, handle_wasm_pack,
};
use crate::network::{FirewallAction, PacketEvent, PacketStatus, Protocol};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CommandOutput {
    pub stdout: String,
    pub cwd: String,
    pub clear_screen: bool,
    pub packets: Vec<PacketEvent>,
    pub flag_unlocked: Option<String>,
    pub xp_gained: u32,
}

/// Complete autocomplete command catalog exported to the xterm.js UI.
pub fn autocomplete_commands() -> Vec<&'static str> {
    vec![
        "help",
        "ls",
        "ls -la",
        "cd",
        "pwd",
        "cat README.txt",
        "cat /proc/cpuinfo",
        "cat /proc/meminfo",
        "cat /var/log/auth.log",
        "cat /var/log/firewall.log",
        "cat /srv/web/app_axum.rs",
        "cat /opt/cyberpress/Dockerfile",
        "cat /opt/cyberpress/curriculum.toml",
        "cat /home/student/.secret_note | grep FLAG",
        "mkdir latihan",
        "touch catatan.txt",
        "echo halo > catatan.txt",
        "chmod +x scripts/audit.py",
        "find /home/student secret",
        "grep FAILED /var/log/auth.log",
        "nslookup lab.cyberpress.dev",
        "dig srv-app.local",
        "ping 10.10.2.50",
        "scan 10.10.2.50",
        "nc 10.10.2.50 22",
        "nc 10.10.2.50 2220",
        "curl http://104.21.40.10",
        "curl http://lab.cyberpress.dev",
        "curl http://srv-app.local",
        "curl https://srv-app.local",
        "curl -v http://srv-app.local:3000/api/status",
        "ws connect ws://srv-app.local:8080/live",
        "tcpdump -i eth0",
        "ss",
        "ufw status",
        "ufw allow 80/tcp",
        "ufw deny 23/tcp",
        "ufw deny out 3333/tcp",
        "inspect devtools wasm",
        "inspect frontend split-view",
        "inspect topology",
        "git status",
        "git checkout -b feat/modul7",
        "git add .",
        "git commit -m \"feat: ci\"",
        "git log",
        "python3 scripts/audit.py",
        "cargo test",
        "cargo check",
        "cargo check --fix-borrow",
        "wasm-pack build --target web",
        "sql SHOW TABLES",
        "sql SELECT * FROM users",
        "sql EXPLAIN PREPARED",
        "hash sha256 cyberpress",
        "hash argon2 rahasia123",
        "base64 encode cyberpress",
        "base64 decode c2liZXJwcmVzcw==",
        "sqli-test",
        "xss-test",
        "idor-test",
        "patch sqli",
        "patch xss",
        "patch idor",
        "ps",
        "kill 1337",
        "whoami",
        "id",
        "sudo -l",
        "docker-audit",
        "docker-audit --fix",
        "firecracker status",
        "local-runner check",
        "deploy-check tls",
        "deploy-check backup",
        "deploy-check hints",
        "submit FLAG{",
        "reset",
        "clear",
    ]
}

pub fn execute_line(session: &mut LabSession, raw: &str) -> CommandOutput {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return CommandOutput {
            stdout: String::new(),
            cwd: session.fs.cwd.clone(),
            clear_screen: false,
            packets: Vec::new(),
            flag_unlocked: None,
            xp_gained: 0,
        };
    }

    let mut combined_out = Vec::new();
    let mut all_packets = Vec::new();
    let mut clear_screen = false;
    let mut flag_unlocked = None;
    let mut xp_gained = 0;

    for segment in trimmed.split("&&") {
        let seg = segment.trim();
        if seg.is_empty() {
            continue;
        }
        let step = execute_pipeline(session, seg);
        if step.clear_screen {
            clear_screen = true;
            combined_out.clear();
        } else if !step.stdout.is_empty() {
            combined_out.push(step.stdout);
        }
        all_packets.extend(step.packets);
        if step.flag_unlocked.is_some() {
            flag_unlocked = step.flag_unlocked;
        }
        xp_gained += step.xp_gained;
    }

    CommandOutput {
        stdout: combined_out.join("\n"),
        cwd: session.fs.cwd.clone(),
        clear_screen,
        packets: all_packets,
        flag_unlocked,
        xp_gained,
    }
}

fn execute_pipeline(session: &mut LabSession, line: &str) -> CommandOutput {
    // Handle simple output redirection (`>>` or `>`)
    let (cmd_part, redirect) = if let Some((left, right)) = line.split_once(">>") {
        (left.trim(), Some((true, right.trim())))
    } else if let Some((left, right)) = line.split_once('>') {
        (left.trim(), Some((false, right.trim())))
    } else {
        (line.trim(), None)
    };

    let stages: Vec<&str> = cmd_part
        .split('|')
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .collect();
    if stages.is_empty() {
        return empty_out(session);
    }

    let mut result = execute_single(session, stages[0], None);
    for stage in &stages[1..] {
        let stdin = result.stdout.clone();
        let next = execute_single(session, stage, Some(&stdin));
        result.stdout = next.stdout;
        result.packets.extend(next.packets);
        if next.flag_unlocked.is_some() {
            result.flag_unlocked = next.flag_unlocked;
        }
        result.xp_gained += next.xp_gained;
    }

    if let Some((append, target_file)) = redirect {
        if target_file.is_empty() {
            result.stdout = "Syntax error: nama file tujuan redirect kosong.".into();
        } else {
            let res = if append {
                session.fs.append_file(target_file, &result.stdout)
            } else {
                session.fs.write_file(target_file, result.stdout.clone())
            };
            result.stdout = match res {
                Ok(p) => format!("Output ditulis ke {p}"),
                Err(e) => e,
            };
        }
    }

    result.cwd = session.fs.cwd.clone();
    result
}

fn empty_out(session: &LabSession) -> CommandOutput {
    CommandOutput {
        stdout: String::new(),
        cwd: session.fs.cwd.clone(),
        clear_screen: false,
        packets: Vec::new(),
        flag_unlocked: None,
        xp_gained: 0,
    }
}

fn execute_single(session: &mut LabSession, cmd_line: &str, stdin: Option<&str>) -> CommandOutput {
    let parts: Vec<&str> = cmd_line.split_whitespace().collect();
    let Some(&cmd) = parts.first() else {
        return empty_out(session);
    };
    let args = &parts[1..];
    let mut packets = Vec::new();
    let mut flag_unlocked = None;
    let mut xp_gained = 0;

    let stdout = match cmd {
        "clear" => {
            return CommandOutput {
                stdout: String::new(),
                cwd: session.fs.cwd.clone(),
                clear_screen: true,
                packets,
                flag_unlocked,
                xp_gained,
            };
        }

        "help" => help_text(),
        "pwd" => session.fs.cwd.clone(),
        "whoami" => "student".into(),
        "id" => "uid=1000(student) gid=1000(student) groups=1000(student),27(sudo-limited)".into(),

        "ls" => {
            let mut show_all = false;
            let mut long_fmt = false;
            let mut target = None;
            for a in args {
                if a.starts_with('-') {
                    if a.contains('a') {
                        show_all = true;
                    }
                    if a.contains('l') {
                        long_fmt = true;
                    }
                } else {
                    target = Some(*a);
                }
            }
            match session.fs.list_dir(target, show_all, long_fmt) {
                Ok(s) => s,
                Err(e) => e,
            }
        }

        "cd" => {
            let dest = args.first().copied().unwrap_or("~");
            match session.fs.change_dir(dest) {
                Ok(_) => String::new(),
                Err(e) => e,
            }
        }

        "cat" => match args.first() {
            Some(path) => match session.fs.read_file(path) {
                Ok(text) => text.to_string(),
                Err(e) => e,
            },
            None => stdin.unwrap_or("Penggunaan: cat <file>").to_string(),
        },

        "echo" => args.join(" ").trim_matches('"').to_string(),

        "mkdir" => match args.first() {
            Some(dir) => session.fs.make_dir(dir).unwrap_or_else(|e| e),
            None => "Penggunaan: mkdir <nama-folder>".into(),
        },

        "touch" => match args.first() {
            Some(file) => match session.fs.write_file(file, String::new()) {
                Ok(p) => format!("File kosong dibuat: {p}"),
                Err(e) => e,
            },
            None => "Penggunaan: touch <nama-file>".into(),
        },

        "cp" if args.len() >= 2 => session.fs.copy_file(args[0], args[1]).unwrap_or_else(|e| e),
        "cp" => "Penggunaan: cp <sumber> <tujuan>".into(),

        "mv" if args.len() >= 2 => session.fs.move_file(args[0], args[1]).unwrap_or_else(|e| e),
        "mv" => "Penggunaan: mv <sumber> <tujuan>".into(),

        "rm" => match args.first() {
            Some(f) => session.fs.remove_file(f).unwrap_or_else(|e| e),
            None => "Penggunaan: rm <file>".into(),
        },

        "chmod" if args.len() >= 2 => session.fs.chmod(args[0], args[1]).unwrap_or_else(|e| e),
        "chmod" => "Penggunaan: chmod +x <file> (atau 600, 644, 755)".into(),

        "find" => {
            let root = args.first().copied().unwrap_or(".");
            let needle = args.get(1).copied().unwrap_or("");
            let matches = session.fs.find_files(root, needle);
            if matches.is_empty() {
                format!("find: tidak ditemukan file cocok '{needle}' di {root}")
            } else {
                matches.join("\n")
            }
        }

        "grep" => {
            let Some(pattern) = args.first().copied() else {
                return CommandOutput {
                    stdout: "Penggunaan: grep <pola> <file> (atau lewat pipe `cat file | grep pola`)"
                        .into(),
                    ..empty_out(session)
                };
            };
            let source = if let Some(file) = args.get(1) {
                match session.fs.read_file(file) {
                    Ok(t) => t.to_string(),
                    Err(e) => return CommandOutput { stdout: e, ..empty_out(session) },
                }
            } else if let Some(pipe_in) = stdin {
                pipe_in.to_string()
            } else {
                return CommandOutput {
                    stdout: "grep: berikan nama file atau sambungkan dengan pipe `|`.".into(),
                    ..empty_out(session)
                };
            };
            let pat_lower = pattern.to_lowercase();
            let matched: Vec<&str> = source
                .lines()
                .filter(|l| l.to_lowercase().contains(&pat_lower))
                .collect();
            if matched.is_empty() {
                format!("(tidak ada baris yang cocok dengan '{pattern}')")
            } else {
                matched.join("\n")
            }
        }

        "head" | "tail" | "wc" => handle_text_filter(cmd, args, stdin, session),

        "nslookup" | "dig" => handle_dns(session, cmd, args, &mut packets),
        "ping" => handle_ping(session, args, &mut packets),
        "scan" | "nmap" => handle_scan(session, args, &mut packets),
        "nc" | "telnet" | "ssh" => handle_nc(session, args, &mut packets),
        "curl" => handle_curl(session, args, &mut packets),
        "ws" => handle_websocket(args, &mut packets),
        "tcpdump" => handle_tcpdump(&mut packets),
        "ss" | "netstat" => {
            let mut lines = vec!["State   Proto  Local Address:Port   Process/Service".to_string()];
            for svc in session.network.services.values() {
                lines.push(format!(
                    "LISTEN  {:<5?}  0.0.0.0:{:<12} {}",
                    svc.protocol, svc.port, svc.service
                ));
            }
            lines.join("\n")
        }
        "ufw" | "firewall" => handle_ufw(session, args),

        "inspect" => handle_inspect(args, &mut packets),
        "git" => handle_git(&mut session.labs.git, args),
        "python3" | "python" => handle_python(session, args),
        "cargo" => handle_cargo(args),
        "rustc" => "rustc --explain E0382: Nilai pada Heap (seperti String/Vec) hanya boleh punya 1 pemilik (Owner). Gunakan `&referensi` untuk meminjam tanpa memindahkan kepemilikan!".into(),
        "wasm-pack" => handle_wasm_pack(args),
        "sql" => handle_sql(&args.join(" ")),
        "hash" | "base64" => handle_crypto(cmd, args),
        "recon" => "=== RECONNAISSANCE LEGAL: srv-app.local ===\n\
             TLS Cert  : CN=srv-app.local, Issuer=CyberPress CA, TLS 1.3 (AES-256-GCM)\n\
             Headers   : X-Frame-Options: DENY | Strict-Transport-Security: max-age=31536000\n\
             CIA Triad : Confidentiality (TLS) · Integrity (SHA-256) · Availability (Rate Limit)\n\
             Lanjut uji `hash sha256 cyberpress` untuk membuka Flag Modul 16!"
            .into(),
        "sqli-test" | "xss-test" | "idor-test" | "patch" => {
            handle_owasp(&mut session.labs.owasp, cmd, args, &mut packets)
        }
        "ps" => handle_ps(session),
        "kill" => handle_kill(session, args),
        "sudo" => handle_sudo(args),
        "docker-audit" | "docker" => handle_docker(session, args),
        "firecracker" => "=== FIRECRACKER MICROVM (BERBASIS RUST) ===\n\
                          Isolasi    : KVM Hardware Virtualization (kernel terpisah per lab!)\n\
                          Boot time  : ~125 ms | Overhead RAM: ~5 MiB per MicroVM\n\
                          Keamanan   : Jauh lebih kuat daripada container biasa untuk lab RCE nyata."
            .into(),
        "local-runner" => handle_local_runner(session, args),
        "deploy-check" => handle_deploy_check(session, args),

        "submit" => match args.first().copied() {
            Some(flag) => {
                let (ok, msg, xp) = session.submit_flag(flag);
                if ok {
                    flag_unlocked = Some(flag.trim().to_string());
                    xp_gained = xp;
                }
                msg
            }
            None => "Penggunaan: submit FLAG{ISI_FLAG_KAMU}".into(),
        },

        "reset" => {
            session.reset_lab();
            "Lab di-reset bersih (Filesystem, Firewall, Git, OWASP, & 3D Hardware kembali awal). XP & Flag kamu TETAP AMAN!".into()
        }

        other => format!(
            "Perintah '{other}' tidak dikenal di CyberPress Shell. Ketik `help` untuk daftar lengkap."
        ),
    };

    CommandOutput {
        stdout,
        cwd: session.fs.cwd.clone(),
        clear_screen: false,
        packets,
        flag_unlocked,
        xp_gained,
    }
}

fn help_text() -> String {
    "Perintah CyberPress Virtual Shell v1.0 (Rust WASM — 21 Modul):\n\
     [Linux]     pwd, ls [-la], cd, cat, echo, mkdir, touch, cp, mv, rm, chmod, find, grep, ps, kill, sudo -l, |, >\n\
     [Jaringan]  nslookup, dig, ping, scan/nmap, nc, curl [-v], ws, tcpdump, ss, ufw [status|allow|deny|deny out 3333/tcp]\n\
     [Dev/Kode]  inspect, git, python3, cargo, wasm-pack, sql\n\
     [Security]  hash [sha256|argon2], base64, recon, sqli-test, xss-test, idor-test, patch, docker-audit, firecracker\n\
     [Produksi]  local-runner check, deploy-check [tls|backup|hints], submit FLAG{...}, reset, clear"
        .into()
}

fn handle_text_filter(
    cmd: &str,
    args: &[&str],
    stdin: Option<&str>,
    session: &LabSession,
) -> String {
    let text = if let Some(path) = args.last().filter(|a| !a.starts_with('-')) {
        match session.fs.read_file(path) {
            Ok(s) => s.to_string(),
            Err(e) => return e,
        }
    } else if let Some(s) = stdin {
        s.to_string()
    } else {
        return format!("Penggunaan: {cmd} <file> atau lewat pipe `|`");
    };
    let lines: Vec<&str> = text.lines().collect();
    match cmd {
        "head" => lines.iter().take(5).copied().collect::<Vec<_>>().join("\n"),
        "tail" => {
            let skip = lines.len().saturating_sub(5);
            lines[skip..].join("\n")
        }
        "wc" => format!(
            "{} baris, {} kata, {} byte",
            lines.len(),
            text.split_whitespace().count(),
            text.len()
        ),
        _ => text,
    }
}

fn handle_dns(
    session: &LabSession,
    cmd: &str,
    args: &[&str],
    packets: &mut Vec<PacketEvent>,
) -> String {
    let domain = args.first().copied().unwrap_or("lab.cyberpress.dev");
    if let Some(ip) = session.network.dns_records.get(&domain.to_lowercase()) {
        packets.push(PacketEvent {
            from_node: "laptop".into(),
            to_node: "dns".into(),
            protocol: Protocol::Udp,
            port: 53,
            status: PacketStatus::Allowed,
            label: "DNS UDP:53".into(),
            detail: format!("{domain} -> {ip}"),
        });
        let extra = if cmd == "dig" {
            "\n;; Query time: 2 msec | Protocol: UDP/53 | Flag Modul 6: jalankan `tcpdump -i eth0`!"
        } else {
            ""
        };
        format!("Server:  1.1.1.1 (Cloudflare DNS)\nName:    {domain}\nAddress: {ip}{extra}")
    } else {
        packets.push(PacketEvent {
            from_node: "laptop".into(),
            to_node: "dns".into(),
            protocol: Protocol::Udp,
            port: 53,
            status: PacketStatus::Blocked,
            label: "NXDOMAIN".into(),
            detail: format!("Domain '{domain}' tidak ditemukan."),
        });
        format!("** server can't find {domain}: NXDOMAIN")
    }
}

fn handle_ping(session: &LabSession, args: &[&str], packets: &mut Vec<PacketEvent>) -> String {
    let host = args.first().copied().unwrap_or("10.10.2.50");
    let known = host == "10.10.2.50"
        || host == "10.10.2.1"
        || host == "1.1.1.1"
        || session.network.dns_records.contains_key(host)
        || session.network.nodes.iter().any(|n| n.ip == host);
    if known {
        let target_node = if host == "1.1.1.1" {
            "dns"
        } else if host == "10.10.2.1" {
            "firewall"
        } else {
            "server"
        };
        packets.push(PacketEvent {
            from_node: "laptop".into(),
            to_node: target_node.into(),
            protocol: Protocol::Icmp,
            port: 0,
            status: PacketStatus::Allowed,
            label: "ICMP ECHO".into(),
            detail: format!("Reply from {host} time=1.2ms"),
        });
        format!(
            "PING {host}: 56 data bytes\n\
             64 bytes from {host}: icmp_seq=1 ttl=64 time=1.2 ms\n\
             64 bytes from {host}: icmp_seq=2 ttl=64 time=1.1 ms\n\
             --- 2 packets transmitted, 2 received, 0% packet loss ---"
        )
    } else {
        format!("ping: host '{host}' di luar lab (coba `ping 10.10.2.50`).")
    }
}

fn handle_scan(session: &mut LabSession, args: &[&str], packets: &mut Vec<PacketEvent>) -> String {
    let default_target = session
        .network
        .nodes
        .iter()
        .find(|n| n.role == "server")
        .map(|n| n.ip.clone())
        .unwrap_or_else(|| "10.10.2.50".into());
    let target = args.last().copied().unwrap_or(default_target.as_str());
    let allowed_target = target == "10.10.2.50"
        || target == "srv-app.local"
        || session
            .network
            .nodes
            .iter()
            .any(|n| n.ip == target || n.label == target);
    if !allowed_target {
        return format!(
            "Target '{target}' di luar jangkauan lab legal. Gunakan `scan {default_target}`."
        );
    }

    let mut lines = vec![
        format!("CyberPress Port Scanner (Simulasi Legal) -> {target}"),
        "PORT      PROTO  SERVICE   STATE         KETERANGAN".to_string(),
    ];
    let ports: Vec<u16> = session.network.services.keys().copied().collect();
    for p in ports {
        let (status, _, ev) = session.network.probe_port(p);
        let svc = &session.network.services[&p];
        let state_str = match status {
            PacketStatus::Allowed => "OPEN         ",
            PacketStatus::Blocked => "FILTERED     ",
            PacketStatus::Logged => "OPEN [ALERT] ",
        };
        if status == PacketStatus::Logged {
            session.fs.append_log(&format!(
                "[IDS] Scan menyentuh port berbahaya {p}/tcp ({})",
                svc.service
            ));
        }
        lines.push(format!(
            "{:<9} {:<6?} {:<9} {} {}",
            p, svc.protocol, svc.service, state_str, svc.risk_note
        ));
        packets.push(ev);
    }
    if let Some(custom) = &session.network.custom_lab {
        lines.push(format!(
            "\n[CUSTOM LAB AKTIF: {}] Flag Custom Lab -> {}",
            custom.title, custom.flag
        ));
    }
    lines.join("\n")
}

fn handle_nc(session: &mut LabSession, args: &[&str], packets: &mut Vec<PacketEvent>) -> String {
    if args.len() < 2 {
        return "Penggunaan: nc <ip> <port> (contoh: nc 10.10.2.50 22 atau nc 10.10.2.50 2220)"
            .into();
    }
    let target = args[0];
    let ok_target = target == "10.10.2.50"
        || target == "srv-app.local"
        || session
            .network
            .nodes
            .iter()
            .any(|n| n.ip == target || n.label == target);
    if !ok_target {
        return format!("Target '{target}' di luar lab. Coba `nc 10.10.2.50 2220`.");
    }
    let Ok(port) = args[1].parse::<u16>() else {
        return format!("Nomor port tidak valid: '{}'", args[1]);
    };
    let (status, msg, ev) = session.network.probe_port(port);
    if status == PacketStatus::Blocked {
        session
            .fs
            .append_log(&format!("[UFW BLOCK] TCP ke {target}:{port} ditolak."));
    } else if status == PacketStatus::Logged {
        session.fs.append_log(&format!(
            "[IDS WARN] Koneksi plaintext ke port {port} terdeteksi!"
        ));
    }
    packets.push(ev);
    msg
}

fn handle_curl(session: &LabSession, args: &[&str], packets: &mut Vec<PacketEvent>) -> String {
    let verbose = args.contains(&"-v") || args.contains(&"-I");
    let url = args
        .iter()
        .rev()
        .find(|a| !a.starts_with('-'))
        .copied()
        .unwrap_or("");
    if url.is_empty() {
        return "Penggunaan: curl [-v] <url> (contoh: curl http://104.21.40.10 atau curl -v http://srv-app.local:3000/api/status)".into();
    }
    if url.contains("104.21.40.10") {
        packets.push(PacketEvent {
            from_node: "laptop".into(),
            to_node: "firewall".into(),
            protocol: Protocol::Tcp,
            port: 80,
            status: PacketStatus::Blocked,
            label: "HTTP 403 (1003)".into(),
            detail: "Direct IP access ditolak Shared IP (tidak ada Host Header).".into(),
        });
        return "HTTP/1.1 403 Forbidden\n\
                Error 1003: Direct IP access not allowed.\n\
                Penjelasan: IP 104.21.40.10 adalah Shared IP — akses lewat nama domain `curl http://lab.cyberpress.dev`!"
            .into();
    }
    if url.contains("lab.cyberpress.dev") {
        packets.push(PacketEvent {
            from_node: "laptop".into(),
            to_node: "server".into(),
            protocol: Protocol::Tcp,
            port: 80,
            status: PacketStatus::Allowed,
            label: "HTTP 200 OK".into(),
            detail: "Host Header: lab.cyberpress.dev diterima!".into(),
        });
        return "HTTP/1.1 200 OK\nHost: lab.cyberpress.dev\n\n\
                Selamat! Host Header terkirim dengan benar -> FLAG{DNS_HOST_HEADER_PAHAM}"
            .into();
    }
    if url.contains(":3000") {
        packets.push(PacketEvent {
            from_node: "laptop".into(),
            to_node: "server".into(),
            protocol: Protocol::Tcp,
            port: 3000,
            status: PacketStatus::Allowed,
            label: "HTTP/2 200".into(),
            detail: "Axum REST API headers & HttpOnly cookie terkirim.".into(),
        });
        let hdr = if verbose {
            "> GET /api/status HTTP/2\n\
             > Host: srv-app.local:3000\n\
             < HTTP/2 200 OK\n\
             < content-type: application/json\n\
             < set-cookie: session=sp_v1; HttpOnly; Secure; SameSite=Strict\n\
             < strict-transport-security: max-age=31536000\n\n"
        } else {
            ""
        };
        return format!(
            "{hdr}{{\"service\":\"cyberpress-axum\",\"tls\":\"1.3\",\"websocket\":\"ws://srv-app.local:8080/live\"}}\n\
             Lanjut uji koneksi real-time dengan: `ws connect ws://srv-app.local:8080/live`"
        );
    }
    if url.contains("10.10.2.50") || url.contains("srv-app.local") {
        let port = if url.starts_with("https://") || url.contains(":443") {
            443
        } else {
            80
        };
        let (status, msg, ev) = session.network.probe_port(port);
        packets.push(ev);
        if port == 80 && status == PacketStatus::Allowed && session.network.is_blue_team_hardened()
        {
            return format!(
                "{msg}\n\n\
                 [BLUE TEAM VERIFIED] Port 80/tcp aktif & Telnet 23/tcp berhasil ditutup!\n\
                 Hadiah Misi Blue Team -> FLAG{{BLUE_TEAM_FIREWALL_AMAN}}"
            );
        }
        if port == 80 && status == PacketStatus::Allowed {
            return format!(
                "{msg}\n\n\
                 Catatan Blue Team: Web port 80 sudah menyala, tapi Telnet 23/tcp MASIH TERBUKA! Tutup dengan `ufw deny 23/tcp`."
            );
        }
        return msg;
    }
    format!("curl: URL '{url}' berada di luar sandbox lab legal.")
}

fn handle_websocket(args: &[&str], packets: &mut Vec<PacketEvent>) -> String {
    let sub = args.first().copied().unwrap_or("connect");
    packets.push(PacketEvent {
        from_node: "laptop".into(),
        to_node: "server".into(),
        protocol: Protocol::Tcp,
        port: 8080,
        status: PacketStatus::Allowed,
        label: "WS 101 LIVE".into(),
        detail: "HTTP Upgrade -> WebSocket full-duplex 2 arah aktif!".into(),
    });
    match sub {
        "ping" => "WebSocket Frame -> PING -> PONG (1.4 ms) | Koneksi real-time xterm.js stabil!\n\
                   Flag Modul 10 -> FLAG{XTERM_TOPOLOGY_REALTIME}"
            .into(),
        _ => "=== WEBSOCKET HANDSHAKE (MODUL 3) ===\n\
              > GET /live HTTP/1.1\n\
              > Upgrade: websocket | Connection: Upgrade\n\
              < HTTP/1.1 101 Switching Protocols\n\
              [TERHUBUNG] Saluran 2 arah real-time terbuka tanpa perlu refresh HTTP!\n\
              Flag Modul 3 -> FLAG{HTTP_TLS_WEBSOCKET_LIVE}"
            .into(),
    }
}

fn handle_tcpdump(packets: &mut Vec<PacketEvent>) -> String {
    packets.push(PacketEvent {
        from_node: "laptop".into(),
        to_node: "server".into(),
        protocol: Protocol::Tcp,
        port: 443,
        status: PacketStatus::Allowed,
        label: "TCP 3-WAY".into(),
        detail: "SYN -> SYN-ACK -> ACK ditangkap tcpdump/Wireshark.".into(),
    });
    "listening on eth0 (Simulasi Wireshark / tcpdump Legal):\n\
     20:15:01.101 IP 10.10.2.10.51422 > 10.10.2.50.443: Flags [S]   (SYN)\n\
     20:15:01.102 IP 10.10.2.50.443   > 10.10.2.10.51422: Flags [S.] (SYN-ACK)\n\
     20:15:01.103 IP 10.10.2.10.51422 > 10.10.2.50.443: Flags [.]   (ACK — Handshake Selesai!)\n\
     20:15:01.105 IP 10.10.2.10.53110 > 1.1.1.1.53: UDP DNS A? srv-app.local\n\n\
     Flag Modul 6 -> FLAG{PACKET_ANALYSIS_WIRESHARK}"
        .into()
}

fn handle_ufw(session: &mut LabSession, args: &[&str]) -> String {
    match args.first().copied().unwrap_or("status") {
        "status" => {
            let mut lines = vec![
                "Status Firewall UFW: ACTIVE".to_string(),
                format!(
                    "Egress Anti-Mining (3333/tcp): {}",
                    if session.network.egress_mining_blocked {
                        "DENY OUT (AMAN)"
                    } else {
                        "ALLOW OUT (PERLU DIBLOKIR DI MODUL 18)"
                    }
                ),
                "Port      Proto  Service   Aturan".to_string(),
            ];
            for svc in session.network.services.values() {
                let act = match svc.firewall {
                    FirewallAction::Allow => "ALLOW",
                    FirewallAction::Deny => "DENY",
                    FirewallAction::LogAllow => "LOG+ALLOW (ALERT)",
                };
                lines.push(format!(
                    "{:<9} {:<6?} {:<9} {}",
                    svc.port, svc.protocol, svc.service, act
                ));
            }
            lines.join("\n")
        }
        "allow" | "deny" => {
            let is_deny = args[0] == "deny";
            if is_deny
                && args.get(1) == Some(&"out")
                && args.get(2).is_some_and(|s| s.starts_with("3333"))
            {
                session.network.egress_mining_blocked = true;
                let mut msg =
                    "Aturan Egress UFW aktif: blokir trafik keluar ke pool crypto-mining 3333/tcp!"
                        .to_string();
                maybe_award_modul18(session, &mut msg);
                return msg;
            }
            let Some(spec) = args.get(1) else {
                return "Penggunaan: ufw allow 80/tcp | ufw deny 23/tcp | ufw deny out 3333/tcp"
                    .into();
            };
            let port_part = spec.split('/').next().unwrap_or("");
            let Ok(port) = port_part.parse::<u16>() else {
                return format!("Format port tidak valid: '{spec}'. Contoh: `ufw allow 80/tcp`.");
            };
            let action = if is_deny {
                FirewallAction::Deny
            } else {
                FirewallAction::Allow
            };
            match session.network.set_firewall(port, action) {
                Ok(mut msg) => {
                    session.fs.append_log(&format!("[UFW RULE] {msg}"));
                    if session.network.is_blue_team_hardened() {
                        msg.push_str(
                            "\nBagus! Sekarang uji web server dengan `curl http://srv-app.local` untuk verifikasi Blue Team!",
                        );
                    }
                    msg
                }
                Err(e) => e,
            }
        }
        _ => "Penggunaan: ufw status | ufw allow 80/tcp | ufw deny 23/tcp | ufw deny out 3333/tcp"
            .into(),
    }
}

fn handle_inspect(args: &[&str], packets: &mut Vec<PacketEvent>) -> String {
    let area = args.first().copied().unwrap_or("");
    let sub = args.get(1).copied().unwrap_or("");
    match area {
        "devtools" => {
            packets.push(PacketEvent {
                from_node: "laptop".into(),
                to_node: "server".into(),
                protocol: Protocol::Tcp,
                port: 443,
                status: PacketStatus::Allowed,
                label: "WASM 200".into(),
                detail: "DevTools Network filter: cyberpress_wasm_bg.wasm (HTTP 200).".into(),
            });
            format!(
                "=== CHROME DEVTOOLS INSPECTOR ({sub}) ===\n\
                 - Elements    : Struktur DOM HTML + CSS Split View grid\n\
                 - Network     : Filter `Wasm` -> cyberpress_wasm_bg.wasm (200 OK, gzip ~100 KB)\n\
                 - Application : localStorage (`cyberpress_progress_v1`) + Cookies\n\
                 - Security    : Valid TLS 1.3 Certificate (Cloudflare Edge)\n\n\
                 Flag Modul 4 -> FLAG{{DEVTOOLS_INSPECTOR_PRO}}"
            )
        }
        "frontend" => "=== FRONTEND AUDIT (MODUL 9) ===\n\
                       - HTML Semantik  : <header>, <main class=\"split-view\">, <section>, <aside>\n\
                       - CSS Grid/Flex  : Desktop 2 kolom (46% / 54%), Mobile toggle otomatis\n\
                       - TypeScript DOM : Strict typing + `fetch()` JSON bridge ke Rust WASM\n\n\
                       Flag Modul 9 -> FLAG{FRONTEND_SPLITVIEW_JSON}"
            .into(),
        "topology" => "=== TERMINAL & BATASAN BROWSER (MODUL 10) ===\n\
                       Mengapa browser TIDAK bisa kirim `ping`/`nmap` raw socket asli?\n\
                       Karena browser mengisolasi tab web (sandbox keamanan) agar situs jahat\n\
                       tidak bisa memindai jaringan Wi-Fi rumahmu secara diam-diam!\n\
                       Solusi CyberPress: Rust -> WASM Simulated Network + xterm.js + 2D SVG.\n\
                       Lanjut ketik `ws ping` untuk membuka Flag Modul 10!"
            .into(),
        _ => "Penggunaan: inspect devtools wasm | inspect frontend split-view | inspect topology".into(),
    }
}

fn handle_python(session: &LabSession, args: &[&str]) -> String {
    let target = args.first().copied().unwrap_or("");
    if target.contains("audit.py") {
        let log = session.fs.read_file("/var/log/auth.log").unwrap_or("");
        let fails = log.lines().filter(|l| l.contains("FAILED")).count();
        format!(
            "[Python 3.12 Sandbox] Menjalankan {target}...\n\
             Membaca /var/log/auth.log...\n\
             Attacker IP terdeteksi: 203.0.113.42 ({fails} percobaan brute-force SSH gagal!)\n\
             Rekomendasi otomatis: blokir IP 203.0.113.42 di Firewall.\n\n\
             Flag Modul 8 -> FLAG{{PYTHON_LOG_AUTOMATION}}"
        )
    } else {
        "Python Sandbox (Modul 8): jalankan skrip audit log siap pakai -> `python3 scripts/audit.py`".into()
    }
}

fn handle_ps(session: &LabSession) -> String {
    let mut lines = vec![
        "PID   USER     CPU%  COMMAND".to_string(),
        "1     root     0.1   /sbin/init".to_string(),
        "412   www-data 1.2   /usr/local/bin/cyberpress-axum".to_string(),
    ];
    if session.labs.ops.miner_pid_alive {
        lines.push(
            "1337  nobody  98.4   /tmp/.xmrig-sim --pool stratum+tcp://evil:3333  [ROGUE MINER!]"
                .into(),
        );
    }
    lines.join("\n")
}

fn handle_kill(session: &mut LabSession, args: &[&str]) -> String {
    if args.first().copied() == Some("1337") {
        session.labs.ops.miner_pid_alive = false;
        let mut msg = "Proses mencurigakan PID 1337 (xmrig-sim) berhasil dihentikan! CPU kembali normal (1.3%).".to_string();
        maybe_award_modul18(session, &mut msg);
        msg
    } else {
        "Penggunaan: kill 1337 (cek PID proses pemakan CPU dulu dengan `ps`)".into()
    }
}

fn handle_sudo(args: &[&str]) -> String {
    if args.first().copied() == Some("-l") {
        "User student may run the following commands on cyberpress:\n  \
         (root) NOPASSWD: /usr/bin/systemctl status cyberpress\n\
         Prinsip Least Privilege: hanya izinkan perintah spesifik, JANGAN beri `(ALL) NOPASSWD: ALL`!"
            .into()
    } else {
        "Penggunaan: sudo -l (audit hak akses sudo legal)".into()
    }
}

fn handle_docker(session: &mut LabSession, args: &[&str]) -> String {
    if args.contains(&"--fix") {
        session.labs.ops.docker_hardened = true;
        let mut msg = "[DOCKER HARDENING AKTIF]\n\
                       - --cap-drop ALL (buang seluruh privilege kernel Linux)\n\
                       - --read-only + --memory 256m --cpus 0.5\n\
                       - Idle auto-shutdown 15 menit aktif (via crate `bollard`)."
            .to_string();
        maybe_award_modul18(session, &mut msg);
        msg
    } else {
        "=== AUDIT CONTAINER DOCKER (MODUL 18) ===\n\
         [WARN] Container lab belum memakai `--cap-drop ALL` dan batas RAM!\n\
         [WARN] Egress port 3333 (crypto-mining) belum diblokir!\n\
         Langkah Blue Team:\n\
           1) Hentikan proses nakal: `ps` lalu `kill 1337`\n\
           2) Blokir egress mining : `ufw deny out 3333/tcp`\n\
           3) Perkeras container   : `docker-audit --fix`"
            .into()
    }
}

fn maybe_award_modul18(session: &LabSession, msg: &mut String) {
    let done = !session.labs.ops.miner_pid_alive
        && session.network.egress_mining_blocked
        && session.labs.ops.docker_hardened;
    if done {
        msg.push_str(
            "\n\n[INFRASTRUKTUR AMAN 100%] Rogue miner mati, Egress Firewall aktif, Docker diperkeras!\n\
             Flag Modul 18 -> FLAG{LINUX_DOCKER_HARDENED}",
        );
    }
}

fn handle_local_runner(session: &mut LabSession, args: &[&str]) -> String {
    if args.first().copied() == Some("check") {
        session.labs.ops.local_runner_checked = true;
        "=== CYBERPRESS LOCAL LAB RUNNER (CLI RUST — MODUL 19) ===\n\
         Mode          : Hybrid Offline-First (0 biaya server untuk lab mesin nyata)\n\
         Custom Builder: Siap membaca JSON/TOML topologi buatanmu dari tab Custom Lab Builder!\n\
         Isolasi       : Rootless Container / Firecracker MicroVM\n\n\
         Flag Modul 19 -> FLAG{CUSTOM_LAB_LOCAL_RUNNER}"
            .into()
    } else {
        "Penggunaan: local-runner check".into()
    }
}

fn handle_deploy_check(session: &mut LabSession, args: &[&str]) -> String {
    let check = args.first().copied().unwrap_or("");
    match check {
        "tls" | "backup" | "hints" => {
            session.labs.ops.prod_checks.insert(check.to_string());
            let done_count = session.labs.ops.prod_checks.len();
            let mut out = format!(
                "[CHECKLIST PRODUKSI {done_count}/3] Verifikasi '{check}' -> OK!\n\
                 Checklist: tls ({}) | backup ({}) | hints ({})",
                if session.labs.ops.prod_checks.contains("tls") { "OK" } else { "BELUM" },
                if session.labs.ops.prod_checks.contains("backup") { "OK" } else { "BELUM" },
                if session.labs.ops.prod_checks.contains("hints") { "OK" } else { "BELUM" },
            );
            if done_count == 3 {
                out.push_str(
                    "\n\n[SELAMAT! LULUS LEVEL MAHIR — CYBERPRESS v1.0 PRODUKSI]\n\
                     Reverse Proxy HTTPS (Cloudflare/Caddy), Backup DB otomatis, Kurikulum TOML/MD, & Legal Disclaimer terverifikasi!\n\
                     Flag Modul 20 -> FLAG{CYBERPRESS_V1_PRODUKSI}",
                );
            }
            out
        }
        _ => "Verifikasi rilis produksi (Modul 20): jalankan `deploy-check tls`, `deploy-check backup`, dan `deploy-check hints`.".into(),
    }
}
