use serde::{Deserialize, Serialize};

use crate::LabSession;
use crate::network::{FirewallAction, PacketEvent, PacketStatus, Protocol};

/// Structured output returned to `xterm.js` and the 2D packet visualizer after every command.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CommandOutput {
    pub stdout: String,
    pub cwd: String,
    pub clear_screen: bool,
    pub packets: Vec<PacketEvent>,
    pub flag_unlocked: Option<String>,
    pub xp_gained: u32,
}

pub fn execute_line(session: &mut LabSession, raw_line: &str) -> CommandOutput {
    let trimmed = raw_line.trim();
    if trimmed.is_empty() {
        return CommandOutput {
            stdout: String::new(),
            cwd: session.fs.cwd().to_string(),
            clear_screen: false,
            packets: Vec::new(),
            flag_unlocked: None,
            xp_gained: 0,
        };
    }

    // Support chaining two commands with `&&` (e.g. `ufw allow 80/tcp && ufw deny 23/tcp`).
    if trimmed.contains("&&") {
        let mut combined_out = Vec::new();
        let mut all_packets = Vec::new();
        let mut clear = false;
        let mut last_flag = None;
        let mut total_xp = 0;

        for part in trimmed.split("&&") {
            let res = execute_single(session, part.trim());
            if !res.stdout.is_empty() {
                combined_out.push(res.stdout);
            }
            all_packets.extend(res.packets);
            clear |= res.clear_screen;
            if res.flag_unlocked.is_some() {
                last_flag = res.flag_unlocked;
            }
            total_xp += res.xp_gained;
        }

        return CommandOutput {
            stdout: combined_out.join("\n"),
            cwd: session.fs.cwd().to_string(),
            clear_screen: clear,
            packets: all_packets,
            flag_unlocked: last_flag,
            xp_gained: total_xp,
        };
    }

    execute_single(session, trimmed)
}

fn execute_single(session: &mut LabSession, input: &str) -> CommandOutput {
    let tokens: Vec<&str> = input.split_whitespace().collect();
    let Some((&cmd, args)) = tokens.split_first() else {
        return empty_out(session);
    };

    let mut packets: Vec<PacketEvent> = Vec::new();
    let mut clear_screen = false;
    let mut flag_unlocked: Option<String> = None;
    let mut xp_gained = 0;

    let stdout = match cmd {
        "help" => "\
Perintah Virtual Shell SiberPress (Rust WASM):
  File & Linux : pwd, ls [dir], cd [dir], cat <file>, clear
  Jaringan     : nslookup <domain>, ping <host>, scan <ip>, nc <ip> <port>, curl <url>, ss
  Firewall     : ufw status, ufw allow <port>/tcp, ufw deny <port>/tcp
  Lab & Misi   : submit FLAG{...}, reset, help"
            .to_string(),

        "pwd" => session.fs.cwd().to_string(),

        "clear" => {
            clear_screen = true;
            String::new()
        }

        "ls" => match session.fs.ls(args.first().copied()) {
            Ok(items) => {
                if items.is_empty() {
                    "(kosong)".to_string()
                } else {
                    items.join("  ")
                }
            }
            Err(err) => err,
        },

        "cd" => {
            let target = args.first().copied().unwrap_or("~");
            match session.fs.cd(target) {
                Ok(_) => String::new(),
                Err(err) => err,
            }
        }

        "cat" => match args.first().copied() {
            Some(path) => match session.fs.cat(path) {
                Ok(content) => content,
                Err(err) => err,
            },
            None => "Penggunaan: cat <nama_file> (contoh: cat README.txt)".to_string(),
        },

        "nslookup" | "dig" => {
            let host = args.first().copied().unwrap_or("");
            if host.is_empty() {
                "Penggunaan: nslookup <domain> (contoh: nslookup lab.siberpress.id)".to_string()
            } else {
                let key = host.to_ascii_lowercase();
                if let Some(ip) = session.network.dns_records.get(&key) {
                    packets.push(PacketEvent {
                        from_node: "laptop".into(),
                        to_node: "dns".into(),
                        protocol: Protocol::Udp,
                        port: 53,
                        status: PacketStatus::Allowed,
                        label: format!("DNS {key}"),
                        detail: format!("UDP/53 -> {ip}"),
                    });
                    format!(
                        "Server:  1.1.1.1 (Cloudflare DNS Sim)\n\
                         Address: 1.1.1.1#53 (UDP)\n\n\
                         Name:    {key}\n\
                         Address: {ip}"
                    )
                } else {
                    packets.push(PacketEvent {
                        from_node: "laptop".into(),
                        to_node: "dns".into(),
                        protocol: Protocol::Udp,
                        port: 53,
                        status: PacketStatus::Blocked,
                        label: "NXDOMAIN".into(),
                        detail: format!("Domain '{host}' tidak terdaftar di lab."),
                    });
                    format!(
                        "** server can't find {host}: NXDOMAIN (coba: lab.siberpress.id atau srv-app.local)"
                    )
                }
            }
        }

        "ping" => {
            let host = args.first().copied().unwrap_or("10.10.2.50");
            let is_known = matches!(
                host,
                "10.10.2.50" | "srv-app.local" | "10.10.2.1" | "1.1.1.1" | "lab.siberpress.id"
            );
            if is_known {
                let dest = if host == "1.1.1.1" { "dns" } else { "server" };
                packets.push(PacketEvent {
                    from_node: "laptop".into(),
                    to_node: dest.into(),
                    protocol: Protocol::Icmp,
                    port: 0,
                    status: PacketStatus::Allowed,
                    label: "ICMP ECHO".into(),
                    detail: format!("Ping ke {host} berhasil (simulasi lokal)."),
                });
                format!(
                    "PING {host} (simulasi Rust WASM): 56 data bytes\n\
                     64 bytes from {host}: icmp_seq=1 ttl=64 time=1.2 ms\n\
                     64 bytes from {host}: icmp_seq=2 ttl=64 time=1.1 ms\n\
                     --- 2 packets transmitted, 2 received, 0% packet loss ---"
                )
            } else {
                format!(
                    "ping: host '{host}' tidak dikenal di jaringan lab (coba `ping 10.10.2.50`)."
                )
            }
        }

        "scan" | "nmap" => {
            let target = args.last().copied().unwrap_or("10.10.2.50");
            if target != "10.10.2.50" && target != "srv-app.local" {
                format!("Target '{target}' di luar jangkauan lab legal. Gunakan `scan 10.10.2.50`.")
            } else {
                let mut lines = vec![
                    format!("SiberPress Port Scanner (Simulasi Legal) -> {target}"),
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
                lines.join("\n")
            }
        }

        "nc" | "telnet" | "ssh" => {
            if args.len() < 2 {
                "Penggunaan: nc <ip> <port> (contoh: nc 10.10.2.50 22 atau nc 10.10.2.50 2220)"
                    .to_string()
            } else {
                let target = args[0];
                let port_res = args[1].parse::<u16>();
                if target != "10.10.2.50" && target != "srv-app.local" {
                    format!("Target '{target}' di luar lab. Coba `nc 10.10.2.50 2220`.")
                } else if let Ok(port) = port_res {
                    let (status, msg, ev) = session.network.probe_port(port);
                    if status == PacketStatus::Blocked {
                        session.fs.append_log(&format!(
                            "[UFW BLOCK] Koneksi TCP ke 10.10.2.50:{port} ditolak."
                        ));
                    } else if status == PacketStatus::Logged {
                        session.fs.append_log(&format!(
                            "[IDS WARN] Koneksi plaintext ke port {port} terdeteksi!"
                        ));
                    }
                    packets.push(ev);
                    msg
                } else {
                    format!("Nomor port tidak valid: '{}'", args[1])
                }
            }
        }

        "curl" => {
            let url = args.first().copied().unwrap_or("");
            if url.is_empty() {
                "Penggunaan: curl <url> (contoh: curl http://104.21.40.10 atau curl http://10.10.2.50:80)"
                    .to_string()
            } else if url.contains("104.21.40.10") {
                packets.push(PacketEvent {
                    from_node: "laptop".into(),
                    to_node: "firewall".into(),
                    protocol: Protocol::Tcp,
                    port: 80,
                    status: PacketStatus::Blocked,
                    label: "HTTP 403 (1003)".into(),
                    detail: "Direct IP access ditolak Shared IP (tidak ada Host Header).".into(),
                });
                "HTTP/1.1 403 Forbidden\n\
                 Error 1003: Direct IP access not allowed.\n\
                 Penjelasan: IP 104.21.40.10 adalah Shared IP — gunakan nama domain `curl http://lab.siberpress.id`!"
                    .to_string()
            } else if url.contains("lab.siberpress.id") {
                packets.push(PacketEvent {
                    from_node: "laptop".into(),
                    to_node: "server".into(),
                    protocol: Protocol::Tcp,
                    port: 80,
                    status: PacketStatus::Allowed,
                    label: "HTTP 200 OK".into(),
                    detail: "Host Header: lab.siberpress.id diterima!".into(),
                });
                "HTTP/1.1 200 OK\n\
                 Host: lab.siberpress.id\n\n\
                 Selamat! Host Header terkirim dengan benar -> FLAG{DNS_HOST_HEADER_PAHAM}"
                    .to_string()
            } else if url.contains("10.10.2.50") || url.contains("srv-app.local") {
                let port = if url.starts_with("https://") || url.contains(":443") {
                    443
                } else {
                    80
                };
                let (status, msg, ev) = session.network.probe_port(port);
                packets.push(ev);
                if port == 80
                    && status == PacketStatus::Allowed
                    && session.network.is_blue_team_hardened()
                {
                    format!(
                        "{msg}\n\n\
                         [BLUE TEAM VERIFIED] Port 80/tcp aktif & Telnet 23/tcp berhasil ditutup!\n\
                         Hadiah Misi Blue Team -> FLAG{{BLUE_TEAM_FIREWALL_AMAN}}"
                    )
                } else if port == 80 && status == PacketStatus::Allowed {
                    format!(
                        "{msg}\n\n\
                         Catatan Blue Team: Web port 80 sudah menyala, tapi port Telnet berbahaya 23/tcp MASIH TERBUKA! Tutup dulu dengan `ufw deny 23/tcp`."
                    )
                } else {
                    msg
                }
            } else {
                format!("curl: URL '{url}' berada di luar sandbox lab.")
            }
        }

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

        "submit" => match args.first().copied() {
            Some(flag) => {
                let (ok, msg, xp) = session.submit_flag(flag);
                if ok {
                    flag_unlocked = Some(flag.trim().to_string());
                    xp_gained = xp;
                }
                msg
            }
            None => "Penggunaan: submit FLAG{...}".to_string(),
        },

        "reset" => {
            session.reset_lab();
            "Lab jaringan & filesystem di-reset ke kondisi awal (progres Flag & XP tetap aman)."
                .to_string()
        }

        other => format!(
            "Perintah tidak dikenal: '{other}'. Ketik `help` untuk melihat semua perintah lab."
        ),
    };

    CommandOutput {
        stdout,
        cwd: session.fs.cwd().to_string(),
        clear_screen,
        packets,
        flag_unlocked,
        xp_gained,
    }
}

fn handle_ufw(session: &mut LabSession, args: &[&str]) -> String {
    match args.first().copied() {
        Some("status") | None => {
            let mut lines = vec![
                "Status: active (SiberPress UFW Firewall Simulator)".to_string(),
                "To           Action       Service".to_string(),
                "--           ------       -------".to_string(),
            ];
            for svc in session.network.services.values() {
                let act = match svc.firewall {
                    FirewallAction::Allow => "ALLOW     ",
                    FirewallAction::Deny => "DENY      ",
                    FirewallAction::LogAllow => "ALLOW(LOG)",
                };
                lines.push(format!(
                    "{:<12} {}   {}",
                    format!("{}/{:?}", svc.port, svc.protocol).to_ascii_lowercase(),
                    act,
                    svc.service
                ));
            }
            lines.join("\n")
        }
        Some("allow") => parse_ufw_rule(session, args.get(1).copied(), FirewallAction::Allow),
        Some("deny") => parse_ufw_rule(session, args.get(1).copied(), FirewallAction::Deny),
        Some(sub) => format!(
            "Sub-perintah ufw tidak dikenal: '{sub}'. Gunakan `ufw status`, `ufw allow 80/tcp`, atau `ufw deny 23/tcp`."
        ),
    }
}

fn parse_ufw_rule(session: &mut LabSession, spec: Option<&str>, action: FirewallAction) -> String {
    let Some(raw) = spec else {
        return "Sebutkan portnya, contoh: `ufw allow 80/tcp` atau `ufw deny 23/tcp`.".to_string();
    };
    let port_part = raw.split('/').next().unwrap_or(raw);
    match port_part.parse::<u16>() {
        Ok(port) => match session.network.set_firewall_rule(port, action) {
            Ok(msg) => {
                session.fs.append_log(&format!("[UFW UPDATE] {msg}"));
                msg
            }
            Err(err) => err,
        },
        Err(_) => format!("Port tidak valid: '{raw}' (contoh benar: 80/tcp atau 23/tcp)."),
    }
}

fn empty_out(session: &LabSession) -> CommandOutput {
    CommandOutput {
        stdout: String::new(),
        cwd: session.fs.cwd().to_string(),
        clear_screen: false,
        packets: Vec::new(),
        flag_unlocked: None,
        xp_gained: 0,
    }
}
