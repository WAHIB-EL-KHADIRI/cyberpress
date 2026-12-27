//! Simulated virtual network, TCP/UDP port table, UFW ingress/egress firewall,
//! and Custom Lab Builder injection for CyberPress v1.0.

use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "UPPERCASE")]
pub enum Protocol {
    Tcp,
    Udp,
    Icmp,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum PacketStatus {
    Allowed,
    Blocked,
    Logged,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "UPPERCASE")]
pub enum FirewallAction {
    Allow,
    Deny,
    LogAllow,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ServicePort {
    pub port: u16,
    pub protocol: Protocol,
    pub service: String,
    pub banner: String,
    pub firewall: FirewallAction,
    pub risk_note: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PacketEvent {
    pub from_node: String,
    pub to_node: String,
    pub protocol: Protocol,
    pub port: u16,
    pub status: PacketStatus,
    pub label: String,
    pub detail: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TopologyNode {
    pub id: String,
    pub label: String,
    pub role: String,
    pub ip: String,
    pub x: f32,
    pub y: f32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TopologyEdge {
    pub from: String,
    pub to: String,
    pub label: String,
}

/// Custom lab topology & service config injected from the Custom Lab Builder tab.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CustomLabConfig {
    pub title: String,
    pub description: String,
    pub flag: String,
    pub nodes: Vec<TopologyNode>,
    pub edges: Vec<TopologyEdge>,
    pub services: Vec<ServicePort>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NetworkSnapshot {
    pub nodes: Vec<TopologyNode>,
    pub edges: Vec<TopologyEdge>,
    pub services: Vec<ServicePort>,
    pub blue_team_hardened: bool,
    pub egress_mining_blocked: bool,
    pub custom_lab_title: Option<String>,
}

#[derive(Debug, Clone)]
pub struct VirtualNetwork {
    pub dns_records: BTreeMap<String, String>,
    pub services: BTreeMap<u16, ServicePort>,
    pub nodes: Vec<TopologyNode>,
    pub edges: Vec<TopologyEdge>,
    pub egress_mining_blocked: bool,
    pub custom_lab: Option<CustomLabConfig>,
}

impl Default for VirtualNetwork {
    fn default() -> Self {
        Self::new()
    }
}

impl VirtualNetwork {
    pub fn new() -> Self {
        let nodes = vec![
            TopologyNode {
                id: "laptop".into(),
                label: "Laptop Kamu".into(),
                role: "client".into(),
                ip: "10.10.2.10".into(),
                x: 90.0,
                y: 125.0,
            },
            TopologyNode {
                id: "firewall".into(),
                label: "Firewall UFW".into(),
                role: "firewall".into(),
                ip: "10.10.2.1".into(),
                x: 270.0,
                y: 125.0,
            },
            TopologyNode {
                id: "server".into(),
                label: "srv-app.local".into(),
                role: "server".into(),
                ip: "10.10.2.50".into(),
                x: 455.0,
                y: 72.0,
            },
            TopologyNode {
                id: "dns".into(),
                label: "DNS 1.1.1.1".into(),
                role: "dns".into(),
                ip: "1.1.1.1".into(),
                x: 455.0,
                y: 185.0,
            },
        ];

        let edges = vec![
            TopologyEdge {
                from: "laptop".into(),
                to: "firewall".into(),
                label: "LAN".into(),
            },
            TopologyEdge {
                from: "firewall".into(),
                to: "server".into(),
                label: "DMZ".into(),
            },
            TopologyEdge {
                from: "firewall".into(),
                to: "dns".into(),
                label: "UDP/53".into(),
            },
        ];

        let mut dns_records = BTreeMap::new();
        dns_records.insert("lab.cyberpress.dev".into(), "104.21.40.10".into());
        dns_records.insert("srv-app.local".into(), "10.10.2.50".into());
        dns_records.insert("fw-gateway.local".into(), "10.10.2.1".into());
        dns_records.insert("api.cyberpress.local".into(), "10.10.2.50".into());

        let mut services = BTreeMap::new();
        let defs = [
            ServicePort {
                port: 22,
                protocol: Protocol::Tcp,
                service: "ssh".into(),
                banner: "SSH-2.0-OpenSSH_9.6".into(),
                firewall: FirewallAction::Deny,
                risk_note: "Port SSH standar ditutup firewall untuk mencegah brute-force.".into(),
            },
            ServicePort {
                port: 23,
                protocol: Protocol::Tcp,
                service: "telnet".into(),
                banner: "Telnetd Plaintext Login (TIDAK AMAN!)".into(),
                firewall: FirewallAction::LogAllow,
                risk_note: "BERBAHAYA: Telnet plaintext harus ditutup dengan `ufw deny 23/tcp`."
                    .into(),
            },
            ServicePort {
                port: 53,
                protocol: Protocol::Udp,
                service: "dns".into(),
                banner: "DNS Resolver UDP/53 OK".into(),
                firewall: FirewallAction::Allow,
                risk_note: "Resolusi nama domain ke IP (UDP cepat tanpa handshake).".into(),
            },
            ServicePort {
                port: 80,
                protocol: Protocol::Tcp,
                service: "http".into(),
                banner: "HTTP/1.1 200 OK — CyberPress Web Server".into(),
                firewall: FirewallAction::Deny,
                risk_note: "Web port 80 sedang salah blokir — perbaiki dengan `ufw allow 80/tcp`."
                    .into(),
            },
            ServicePort {
                port: 443,
                protocol: Protocol::Tcp,
                service: "https".into(),
                banner: "TLS 1.3 OK — Sertifikat valid untuk srv-app.local".into(),
                firewall: FirewallAction::Allow,
                risk_note: "Web terenkripsi HTTPS.".into(),
            },
            ServicePort {
                port: 2220,
                protocol: Protocol::Tcp,
                service: "ssh-alt".into(),
                banner:
                    "SSH-2.0-CyberPress_Lab — Akses lab legal berhasil! FLAG{PORT_2220_TCP_TERBUKA}"
                        .into(),
                firewall: FirewallAction::Allow,
                risk_note: "Port SSH alternatif untuk eksperimen koneksi TCP.".into(),
            },
            ServicePort {
                port: 3000,
                protocol: Protocol::Tcp,
                service: "axum-api".into(),
                banner: "Axum 0.8 REST API — Ready (Modul 3, 15, 17)".into(),
                firewall: FirewallAction::Allow,
                risk_note: "Backend Rust Axum simulasi untuk uji HTTP, SQL & OWASP.".into(),
            },
            ServicePort {
                port: 8080,
                protocol: Protocol::Tcp,
                service: "ws-live".into(),
                banner: "HTTP/1.1 101 Switching Protocols (WebSocket Real-Time)".into(),
                firewall: FirewallAction::Allow,
                risk_note: "Endpoint WebSocket 2 arah untuk terminal & telemetry.".into(),
            },
        ];

        for s in defs {
            services.insert(s.port, s);
        }

        Self {
            dns_records,
            services,
            nodes,
            edges,
            egress_mining_blocked: false,
            custom_lab: None,
        }
    }

    pub fn apply_custom_lab(&mut self, cfg: CustomLabConfig) -> Result<String, String> {
        if cfg.title.trim().is_empty() || cfg.nodes.len() < 2 || cfg.services.is_empty() {
            return Err(
                "Custom Lab minimal butuh judul, 2 node topologi, dan 1 port layanan.".into(),
            );
        }
        self.nodes = cfg.nodes.clone();
        self.edges = cfg.edges.clone();
        self.services.clear();
        for svc in &cfg.services {
            self.services.insert(svc.port, svc.clone());
        }
        for node in &cfg.nodes {
            self.dns_records
                .insert(node.label.to_lowercase(), node.ip.clone());
        }
        let title = cfg.title.clone();
        self.custom_lab = Some(cfg);
        Ok(format!(
            "Custom Lab '{title}' aktif di otak Rust WASM! Ketik `scan` atau `ufw status` untuk menguji."
        ))
    }

    pub fn clear_custom_lab(&mut self) {
        *self = Self::new();
    }

    pub fn snapshot(&self) -> NetworkSnapshot {
        NetworkSnapshot {
            nodes: self.nodes.clone(),
            edges: self.edges.clone(),
            services: self.services.values().cloned().collect(),
            blue_team_hardened: self.is_blue_team_hardened(),
            egress_mining_blocked: self.egress_mining_blocked,
            custom_lab_title: self.custom_lab.as_ref().map(|c| c.title.clone()),
        }
    }

    pub fn is_blue_team_hardened(&self) -> bool {
        let telnet_closed = self
            .services
            .get(&23)
            .is_some_and(|s| s.firewall == FirewallAction::Deny);
        let http_open = self
            .services
            .get(&80)
            .is_some_and(|s| s.firewall == FirewallAction::Allow);
        telnet_closed && http_open
    }

    pub fn set_firewall(&mut self, port: u16, action: FirewallAction) -> Result<String, String> {
        let Some(svc) = self.services.get_mut(&port) else {
            return Err(format!("Port {port} tidak terdaftar di server lab ini."));
        };
        svc.firewall = action;
        let label = match action {
            FirewallAction::Allow => "ALLOW",
            FirewallAction::Deny => "DENY",
            FirewallAction::LogAllow => "LOG+ALLOW",
        };
        Ok(format!(
            "Aturan UFW diperbarui: port {port}/{:?} ({}) -> {label}",
            svc.protocol, svc.service
        ))
    }

    pub fn probe_port(&self, port: u16) -> (PacketStatus, String, PacketEvent) {
        let src_id = self
            .nodes
            .first()
            .map(|n| n.id.clone())
            .unwrap_or_else(|| "laptop".into());
        let fw_id = self
            .nodes
            .iter()
            .find(|n| n.role == "firewall")
            .map(|n| n.id.clone())
            .unwrap_or_else(|| src_id.clone());
        let dst_id = self
            .nodes
            .iter()
            .find(|n| n.role == "server")
            .or_else(|| self.nodes.last())
            .map(|n| n.id.clone())
            .unwrap_or_else(|| "server".into());

        let Some(svc) = self.services.get(&port) else {
            let ev = PacketEvent {
                from_node: src_id,
                to_node: fw_id,
                protocol: Protocol::Tcp,
                port,
                status: PacketStatus::Blocked,
                label: format!("TCP:{port} RST"),
                detail: format!("Port {port} tertutup / tidak ada layanan yang mendengar."),
            };
            return (
                PacketStatus::Blocked,
                format!("Koneksi ditolak: port {port} tidak aktif (Connection refused)."),
                ev,
            );
        };

        match svc.firewall {
            FirewallAction::Allow => {
                let ev = PacketEvent {
                    from_node: src_id,
                    to_node: dst_id,
                    protocol: svc.protocol,
                    port,
                    status: PacketStatus::Allowed,
                    label: format!("{:?}:{port} OK", svc.protocol).to_uppercase(),
                    detail: svc.banner.clone(),
                };
                (
                    PacketStatus::Allowed,
                    format!(
                        "[OPEN] Terhubung ke port {port}/{:?} ({})\nBanner: {}",
                        svc.protocol, svc.service, svc.banner
                    ),
                    ev,
                )
            }
            FirewallAction::Deny => {
                let ev = PacketEvent {
                    from_node: src_id,
                    to_node: fw_id,
                    protocol: svc.protocol,
                    port,
                    status: PacketStatus::Blocked,
                    label: format!("{:?}:{port} DROP", svc.protocol).to_uppercase(),
                    detail: format!("Diblokir Firewall UFW: {}", svc.risk_note),
                };
                (
                    PacketStatus::Blocked,
                    format!(
                        "[FILTERED/BLOCKED] Paket ke port {port}/{:?} dihentikan Firewall UFW!\nCatatan: {}",
                        svc.protocol, svc.risk_note
                    ),
                    ev,
                )
            }
            FirewallAction::LogAllow => {
                let ev = PacketEvent {
                    from_node: src_id,
                    to_node: dst_id,
                    protocol: svc.protocol,
                    port,
                    status: PacketStatus::Logged,
                    label: format!("{:?}:{port} ALERT", svc.protocol).to_uppercase(),
                    detail: format!("IDS Log: {}", svc.risk_note),
                };
                (
                    PacketStatus::Logged,
                    format!(
                        "[OPEN + IDS WARNING] Port {port}/{:?} ({}) lolos tapi memicu alarm pengawas!\nBanner: {}\nPeringatan: {}",
                        svc.protocol, svc.service, svc.banner, svc.risk_note
                    ),
                    ev,
                )
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn firewall_changes_port_verdict_and_blue_team_status() {
        let mut net = VirtualNetwork::new();
        assert!(!net.is_blue_team_hardened());
        assert_eq!(net.probe_port(80).0, PacketStatus::Blocked);
        assert_eq!(net.probe_port(23).0, PacketStatus::Logged);

        net.set_firewall(23, FirewallAction::Deny).unwrap();
        net.set_firewall(80, FirewallAction::Allow).unwrap();

        assert!(net.is_blue_team_hardened());
        assert_eq!(net.probe_port(80).0, PacketStatus::Allowed);
        assert_eq!(net.probe_port(23).0, PacketStatus::Blocked);
    }
}
