use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

/// Transport protocol for simulated packets.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "UPPERCASE")]
pub enum Protocol {
    Tcp,
    Udp,
    Icmp,
}

/// Visual packet verdict used by the 2D topology animator:
/// - `Allowed` -> green packet reaches destination
/// - `Blocked` -> red packet drops at firewall
/// - `Logged`  -> yellow packet triggers IDS / audit alert
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum PacketStatus {
    Allowed,
    Blocked,
    Logged,
}

/// Firewall action configured on a simulated port.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "UPPERCASE")]
pub enum FirewallAction {
    Allow,
    Deny,
    LogAllow,
}

/// Single animated packet event rendered on the 2D network topology.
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

/// A topology node rendered on the 2D interactive canvas.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TopologyNode {
    pub id: String,
    pub label: String,
    pub role: String,
    pub ip: String,
    pub x: f32,
    pub y: f32,
}

/// A link connecting two topology nodes.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TopologyEdge {
    pub from: String,
    pub to: String,
    pub label: String,
}

/// A simulated TCP/UDP service listening behind the lab firewall.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ServicePort {
    pub port: u16,
    pub protocol: Protocol,
    pub service: String,
    pub banner: String,
    pub firewall: FirewallAction,
    pub risk_note: String,
}

/// Snapshot of the simulated network topology & firewall rules for the UI.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NetworkSnapshot {
    pub nodes: Vec<TopologyNode>,
    pub edges: Vec<TopologyEdge>,
    pub services: Vec<ServicePort>,
    pub blue_team_hardened: bool,
}

/// Simulated Virtual Network solving the browser's raw-socket limitation.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VirtualNetwork {
    pub nodes: Vec<TopologyNode>,
    pub edges: Vec<TopologyEdge>,
    pub dns_records: BTreeMap<String, String>,
    pub services: BTreeMap<u16, ServicePort>,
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
                x: 85.0,
                y: 130.0,
            },
            TopologyNode {
                id: "firewall".into(),
                label: "Firewall UFW".into(),
                role: "firewall".into(),
                ip: "10.10.2.1".into(),
                x: 270.0,
                y: 130.0,
            },
            TopologyNode {
                id: "server".into(),
                label: "srv-app.local".into(),
                role: "server".into(),
                ip: "10.10.2.50".into(),
                x: 465.0,
                y: 80.0,
            },
            TopologyNode {
                id: "dns".into(),
                label: "DNS 1.1.1.1".into(),
                role: "dns".into(),
                ip: "1.1.1.1".into(),
                x: 465.0,
                y: 190.0,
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
        dns_records.insert("lab.siberpress.id".into(), "104.21.40.10".into());
        dns_records.insert("srv-app.local".into(), "10.10.2.50".into());
        dns_records.insert("fw-gateway.local".into(), "10.10.2.1".into());

        let mut services = BTreeMap::new();
        services.insert(
            22,
            ServicePort {
                port: 22,
                protocol: Protocol::Tcp,
                service: "ssh".into(),
                banner: "OpenSSH_9.6p1 (default port blocked)".into(),
                firewall: FirewallAction::Deny,
                risk_note: "Port SSH standar ditutup firewall untuk mencegah brute-force.".into(),
            },
        );
        services.insert(
            23,
            ServicePort {
                port: 23,
                protocol: Protocol::Tcp,
                service: "telnet".into(),
                banner: "WARNING: Plaintext Telnet daemon active! Password dikirim tanpa enkripsi."
                    .into(),
                firewall: FirewallAction::LogAllow,
                risk_note: "BERBAHAYA: Telnet plaintext harus ditutup dengan `ufw deny 23/tcp`."
                    .into(),
            },
        );
        services.insert(
            53,
            ServicePort {
                port: 53,
                protocol: Protocol::Udp,
                service: "dns".into(),
                banner: "DNS Resolver (UDP 53)".into(),
                firewall: FirewallAction::Allow,
                risk_note: "Resolusi nama domain ke IP (UDP cepat tanpa handshake).".into(),
            },
        );
        services.insert(
            80,
            ServicePort {
                port: 80,
                protocol: Protocol::Tcp,
                service: "http".into(),
                banner: "HTTP/1.1 200 OK — SiberPress App Online!".into(),
                firewall: FirewallAction::Deny,
                risk_note: "Web port 80 sedang salah blokir — perbaiki dengan `ufw allow 80/tcp`."
                    .into(),
            },
        );
        services.insert(
            443,
            ServicePort {
                port: 443,
                protocol: Protocol::Tcp,
                service: "https".into(),
                banner: "TLS 1.3 OK — Sertifikat valid untuk srv-app.local".into(),
                firewall: FirewallAction::Allow,
                risk_note: "Web terenkripsi HTTPS.".into(),
            },
        );
        services.insert(
            2220,
            ServicePort {
                port: 2220,
                protocol: Protocol::Tcp,
                service: "ssh-alt".into(),
                banner:
                    "SSH-2.0-SiberPress_Lab — Akses lab legal berhasil! FLAG{PORT_2220_TCP_TERBUKA}"
                        .into(),
                firewall: FirewallAction::Allow,
                risk_note: "Port SSH alternatif untuk eksperimen koneksi TCP.".into(),
            },
        );

        Self {
            nodes,
            edges,
            dns_records,
            services,
        }
    }

    /// True when the Blue Team mission goals are met: HTTP 80 allowed & insecure Telnet 23 denied.
    pub fn is_blue_team_hardened(&self) -> bool {
        let http_ok = self
            .services
            .get(&80)
            .is_some_and(|s| s.firewall == FirewallAction::Allow);
        let telnet_closed = self
            .services
            .get(&23)
            .is_some_and(|s| s.firewall == FirewallAction::Deny);
        http_ok && telnet_closed
    }

    pub fn snapshot(&self) -> NetworkSnapshot {
        NetworkSnapshot {
            nodes: self.nodes.clone(),
            edges: self.edges.clone(),
            services: self.services.values().cloned().collect(),
            blue_team_hardened: self.is_blue_team_hardened(),
        }
    }

    pub fn set_firewall_rule(
        &mut self,
        port: u16,
        action: FirewallAction,
    ) -> Result<String, String> {
        let Some(svc) = self.services.get_mut(&port) else {
            return Err(format!(
                "Port {port} tidak terdaftar di srv-app.local. Cek `ufw status`."
            ));
        };
        svc.firewall = action;
        let label = match action {
            FirewallAction::Allow => "ALLOW",
            FirewallAction::Deny => "DENY",
            FirewallAction::LogAllow => "LOG+ALLOW",
        };
        Ok(format!(
            "Aturan diperbarui: port {port}/{:?} ({}) -> {label}",
            svc.protocol, svc.service
        ))
    }

    pub fn probe_port(&self, port: u16) -> (PacketStatus, String, PacketEvent) {
        let Some(svc) = self.services.get(&port) else {
            let ev = PacketEvent {
                from_node: "laptop".into(),
                to_node: "firewall".into(),
                protocol: Protocol::Tcp,
                port,
                status: PacketStatus::Blocked,
                label: format!("TCP:{port} CLOSED"),
                detail: format!("Tidak ada layanan mendengar di port {port}."),
            };
            return (
                PacketStatus::Blocked,
                format!("Port {port}/tcp: CLOSED (tidak ada layanan aktif)"),
                ev,
            );
        };

        match svc.firewall {
            FirewallAction::Allow => {
                let ev = PacketEvent {
                    from_node: "laptop".into(),
                    to_node: "server".into(),
                    protocol: svc.protocol,
                    port,
                    status: PacketStatus::Allowed,
                    label: format!("{}:{port} OK", svc.service.to_uppercase()),
                    detail: svc.banner.clone(),
                };
                (
                    PacketStatus::Allowed,
                    format!("Port {port} ({}) OPEN -> {}", svc.service, svc.banner),
                    ev,
                )
            }
            FirewallAction::Deny => {
                let ev = PacketEvent {
                    from_node: "laptop".into(),
                    to_node: "firewall".into(),
                    protocol: svc.protocol,
                    port,
                    status: PacketStatus::Blocked,
                    label: format!("DROP :{port}"),
                    detail: format!("Diblokir Firewall UFW: {}", svc.risk_note),
                };
                (
                    PacketStatus::Blocked,
                    format!(
                        "Port {port} ({}) FILTERED/BLOCKED oleh Firewall! ({})",
                        svc.service, svc.risk_note
                    ),
                    ev,
                )
            }
            FirewallAction::LogAllow => {
                let ev = PacketEvent {
                    from_node: "laptop".into(),
                    to_node: "server".into(),
                    protocol: svc.protocol,
                    port,
                    status: PacketStatus::Logged,
                    label: format!("IDS ALERT :{port}"),
                    detail: format!("Terdeteksi di log IDS: {}", svc.risk_note),
                };
                (
                    PacketStatus::Logged,
                    format!(
                        "Port {port} ({}) OPEN [IDS WARNING] -> {} ({})",
                        svc.service, svc.banner, svc.risk_note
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

        let (status_22, _, _) = net.probe_port(22);
        assert_eq!(status_22, PacketStatus::Blocked);

        let (status_2220, msg, _) = net.probe_port(2220);
        assert_eq!(status_2220, PacketStatus::Allowed);
        assert!(msg.contains("FLAG{PORT_2220_TCP_TERBUKA}"));

        net.set_firewall_rule(80, FirewallAction::Allow).unwrap();
        net.set_firewall_rule(23, FirewallAction::Deny).unwrap();
        assert!(net.is_blue_team_hardened());
    }
}
