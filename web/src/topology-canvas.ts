import { t } from "./i18n";
import type { NetworkSnapshot, PacketEvent, TopologyNode } from "./types";

const SVG_NS = "http://www.w3.org/2000/svg";

const STATUS_COLORS: Record<PacketEvent["status"], string> = {
  allowed: "#22c55e",
  blocked: "#dd2c1e",
  logged: "#ffbf00"
};

export class TopologyVisualizer {
  private svg: SVGSVGElement;
  private logList: HTMLElement;
  private nodes: TopologyNode[] = [];
  private snapshot: NetworkSnapshot | null = null;
  private draggingId: string | null = null;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragMoved = false;
  private onNodeClick?: (node: TopologyNode) => void;

  constructor(
    container: HTMLElement,
    logList: HTMLElement,
    onNodeClick?: (node: TopologyNode) => void
  ) {
    this.logList = logList;
    this.onNodeClick = onNodeClick;
    this.svg = document.createElementNS(SVG_NS, "svg");
    this.svg.setAttribute("viewBox", "0 0 560 250");
    this.svg.classList.add("topology-svg");
    container.innerHTML = "";
    container.appendChild(this.svg);

    this.svg.addEventListener("pointermove", (ev) => this.onPointerMove(ev));
    window.addEventListener("pointerup", () => {
      if (this.draggingId && !this.dragMoved) {
        const clicked = this.nodes.find((n) => n.id === this.draggingId);
        if (clicked && this.onNodeClick) {
          this.onNodeClick(clicked);
        }
      }
      this.draggingId = null;
      this.dragMoved = false;
    });
  }

  update(snapshot: NetworkSnapshot): void {
    const posMap = new Map(this.nodes.map((n) => [n.id, { x: n.x, y: n.y }]));
    const sameTopology =
      this.nodes.length === snapshot.nodes.length &&
      snapshot.nodes.every((n) => posMap.has(n.id));
    this.nodes = snapshot.nodes.map((n) => {
      const prev = sameTopology ? posMap.get(n.id) : undefined;
      return prev ? { ...n, x: prev.x, y: prev.y } : { ...n };
    });
    this.snapshot = snapshot;
    this.render();
  }

  animatePackets(packets: PacketEvent[]): void {
    packets.forEach((pkt, index) => {
      window.setTimeout(() => {
        this.spawnPacket(pkt);
        this.appendPacketLog(pkt);
      }, index * 220);
    });
  }

  private render(): void {
    if (!this.snapshot) return;
    this.svg.innerHTML = "";

    const defs = document.createElementNS(SVG_NS, "defs");
    const pat = document.createElementNS(SVG_NS, "pattern");
    pat.setAttribute("id", "sp-grid");
    pat.setAttribute("width", "24");
    pat.setAttribute("height", "24");
    pat.setAttribute("patternUnits", "userSpaceOnUse");
    const dot = document.createElementNS(SVG_NS, "circle");
    dot.setAttribute("cx", "2");
    dot.setAttribute("cy", "2");
    dot.setAttribute("r", "1");
    dot.setAttribute("fill", "rgba(244, 235, 221, 0.14)");
    pat.appendChild(dot);
    defs.appendChild(pat);
    this.svg.appendChild(defs);

    const bg = document.createElementNS(SVG_NS, "rect");
    bg.setAttribute("width", "560");
    bg.setAttribute("height", "250");
    bg.setAttribute("fill", "url(#sp-grid)");
    this.svg.appendChild(bg);

    if (this.snapshot.custom_lab_title) {
      const banner = document.createElementNS(SVG_NS, "text");
      banner.setAttribute("x", "14");
      banner.setAttribute("y", "18");
      banner.setAttribute("fill", "#ffbf00");
      banner.setAttribute("font-size", "9.5");
      banner.setAttribute("font-family", "IBM Plex Mono, monospace");
      banner.textContent = `${t("ACTIVE CUSTOM LAB:", "CUSTOM LAB AKTIF:")} ${this.snapshot.custom_lab_title}`;
      this.svg.appendChild(banner);
    }

    const hint = document.createElementNS(SVG_NS, "text");
    hint.setAttribute("x", "548");
    hint.setAttribute("y", "240");
    hint.setAttribute("text-anchor", "end");
    hint.setAttribute("fill", "rgba(244, 242, 230, 0.42)");
    hint.setAttribute("font-size", "8.5");
    hint.setAttribute("font-family", "IBM Plex Mono, monospace");
    hint.textContent = t("Click any node to probe · Drag to reposition", "Klik node untuk uji · Geser untuk atur posisi");
    this.svg.appendChild(hint);

    const nodeMap = new Map(this.nodes.map((n) => [n.id, n]));

    for (const edge of this.snapshot.edges) {
      const a = nodeMap.get(edge.from);
      const b = nodeMap.get(edge.to);
      if (!a || !b) continue;

      const line = document.createElementNS(SVG_NS, "line");
      line.setAttribute("x1", String(a.x));
      line.setAttribute("y1", String(a.y));
      line.setAttribute("x2", String(b.x));
      line.setAttribute("y2", String(b.y));
      line.setAttribute("stroke", "rgba(244, 235, 221, 0.32)");
      line.setAttribute("stroke-width", "2");
      line.setAttribute("stroke-dasharray", "5 4");
      this.svg.appendChild(line);

      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2 - 8;
      const txt = document.createElementNS(SVG_NS, "text");
      txt.setAttribute("x", String(mx));
      txt.setAttribute("y", String(my));
      txt.setAttribute("text-anchor", "middle");
      txt.setAttribute("fill", "rgba(244, 242, 230, 0.58)");
      txt.setAttribute("font-size", "9");
      txt.setAttribute("font-family", "Roboto Mono, monospace");
      txt.textContent = edge.label;
      this.svg.appendChild(txt);
    }

    for (const node of this.nodes) {
      const g = document.createElementNS(SVG_NS, "g");
      g.classList.add("topo-node");
      g.setAttribute("transform", `translate(${node.x}, ${node.y})`);
      g.style.cursor = "pointer";

      const isFw = node.role === "firewall";
      const strokeColor = isFw
        ? this.snapshot.blue_team_hardened
          ? "#22c55e"
          : "#ff5206"
        : node.role === "server"
          ? "#38bdf8"
          : "#f4f2e6";

      const rect = document.createElementNS(SVG_NS, "rect");
      rect.setAttribute("x", "-56");
      rect.setAttribute("y", "-24");
      rect.setAttribute("width", "112");
      rect.setAttribute("height", "48");
      rect.setAttribute("rx", "6");
      rect.setAttribute("fill", "#17151c");
      rect.setAttribute("stroke", strokeColor);
      rect.setAttribute("stroke-width", isFw ? "2.4" : "1.5");
      g.appendChild(rect);

      const title = document.createElementNS(SVG_NS, "text");
      title.setAttribute("y", "-4");
      title.setAttribute("text-anchor", "middle");
      title.setAttribute("fill", "#f4f2e6");
      title.setAttribute("font-size", "10.5");
      title.setAttribute("font-weight", "600");
      title.setAttribute("font-family", "IBM Plex Mono, monospace");
      title.textContent = node.label;
      g.appendChild(title);

      const sub = document.createElementNS(SVG_NS, "text");
      sub.setAttribute("y", "13");
      sub.setAttribute("text-anchor", "middle");
      sub.setAttribute("fill", "#aba9a1");
      sub.setAttribute("font-size", "9");
      sub.setAttribute("font-family", "Roboto Mono, monospace");
      sub.textContent = node.ip;
      g.appendChild(sub);

      g.addEventListener("pointerdown", (ev) => {
        ev.preventDefault();
        this.draggingId = node.id;
        this.dragStartX = ev.clientX;
        this.dragStartY = ev.clientY;
        this.dragMoved = false;
      });

      this.svg.appendChild(g);
    }
  }

  private spawnPacket(pkt: PacketEvent): void {
    const nodeMap = new Map(this.nodes.map((n) => [n.id, n]));
    const start = nodeMap.get(pkt.from_node) ?? nodeMap.get("laptop") ?? this.nodes[0];
    const fw = this.nodes.find((n) => n.role === "firewall") ?? nodeMap.get("firewall");
    const end = nodeMap.get(pkt.to_node) ?? fw ?? this.nodes[this.nodes.length - 1];
    if (!start || !end) return;

    const waypoints: TopologyNode[] =
      fw && start.id !== fw.id && end.id !== fw.id ? [start, fw, end] : [start, end];

    const color = STATUS_COLORS[pkt.status];
    const g = document.createElementNS(SVG_NS, "g");

    const circle = document.createElementNS(SVG_NS, "circle");
    circle.setAttribute("r", "6.5");
    circle.setAttribute("fill", color);
    circle.setAttribute("stroke", "#0f0d0a");
    circle.setAttribute("stroke-width", "1.5");
    g.appendChild(circle);

    const badge = document.createElementNS(SVG_NS, "text");
    badge.setAttribute("y", "-11");
    badge.setAttribute("text-anchor", "middle");
    badge.setAttribute("fill", color);
    badge.setAttribute("font-size", "9");
    badge.setAttribute("font-weight", "700");
    badge.setAttribute("font-family", "Roboto Mono, monospace");
    badge.textContent = pkt.label;
    g.appendChild(badge);

    g.setAttribute("transform", `translate(${start.x}, ${start.y})`);
    this.svg.appendChild(g);

    const duration = 900;
    let t0: number | null = null;

    const step = (now: number) => {
      if (t0 === null) t0 = now;
      const progress = Math.max(0, Math.min(1, (now - t0) / duration));
      const segments = Math.max(1, waypoints.length - 1);
      const scaled = progress * segments;
      const segIdx = Math.max(0, Math.min(segments - 1, Math.floor(scaled)));
      const localT = scaled - segIdx;
      const p0 = waypoints[segIdx];
      const p1 = waypoints[segIdx + 1];
      if (!p0 || !p1) {
        g.remove();
        return;
      }
      const x = p0.x + (p1.x - p0.x) * localT;
      const y = p0.y + (p1.y - p0.y) * localT;
      g.setAttribute("transform", `translate(${x}, ${y})`);

      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        window.setTimeout(() => g.remove(), 450);
      }
    };

    requestAnimationFrame(step);
  }

  private appendPacketLog(pkt: PacketEvent): void {
    const item = document.createElement("div");
    item.className = `packet-log-item status-${pkt.status}`;
    const tag =
      pkt.status === "allowed"
        ? t("ALLOW", "LOLOS")
        : pkt.status === "blocked"
          ? t("BLOCK", "BLOKIR")
          : t("IDS LOG", "LOG IDS");
    item.innerHTML = `<span class="pkt-pill">${tag}</span> <strong>${pkt.protocol}:${pkt.port}</strong> — ${escapeHtml(pkt.detail)}`;
    this.logList.prepend(item);
    while (this.logList.children.length > 8) {
      this.logList.lastElementChild?.remove();
    }
  }

  private onPointerMove(ev: PointerEvent): void {
    if (!this.draggingId) return;
    if (Math.hypot(ev.clientX - this.dragStartX, ev.clientY - this.dragStartY) > 5) {
      this.dragMoved = true;
    }
    if (!this.dragMoved) return;
    const rect = this.svg.getBoundingClientRect();
    const scaleX = 560 / rect.width;
    const scaleY = 250 / rect.height;
    const x = Math.max(60, Math.min(500, (ev.clientX - rect.left) * scaleX));
    const y = Math.max(30, Math.min(220, (ev.clientY - rect.top) * scaleY));
    const node = this.nodes.find((n) => n.id === this.draggingId);
    if (node) {
      node.x = x;
      node.y = y;
      this.render();
    }
  }
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
