export type PacketStatus = "allowed" | "blocked" | "logged";

export interface PacketEvent {
  from_node: string;
  to_node: string;
  protocol: "TCP" | "UDP" | "ICMP";
  port: number;
  status: PacketStatus;
  label: string;
  detail: string;
}

export interface CommandOutput {
  stdout: string;
  cwd: string;
  clear_screen: boolean;
  packets: PacketEvent[];
  flag_unlocked: string | null;
  xp_gained: number;
}

export interface TopologyNode {
  id: string;
  label: string;
  role: string;
  ip: string;
  x: number;
  y: number;
}

export interface TopologyEdge {
  from: string;
  to: string;
  label: string;
}

export interface ServicePort {
  port: number;
  protocol: "TCP" | "UDP" | "ICMP";
  service: string;
  banner: string;
  firewall: "ALLOW" | "DENY" | "LOGALLOW";
  risk_note: string;
}

export interface CustomLabConfig {
  title: string;
  description: string;
  flag: string;
  nodes: TopologyNode[];
  edges: TopologyEdge[];
  services: ServicePort[];
}

export interface NetworkSnapshot {
  nodes: TopologyNode[];
  edges: TopologyEdge[];
  services: ServicePort[];
  blue_team_hardened: boolean;
  egress_mining_blocked: boolean;
  custom_lab_title: string | null;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correct_index: number;
  explanation: string;
}

export interface FlagMission {
  id: string;
  title: string;
  team: string;
  xp: number;
  description: string;
}

export interface LearningModule {
  id: string;
  number: number;
  tier_num: number;
  tier: string;
  title: string;
  subtitle: string;
  mode_tags: string[];
  analogy_md: string;
  experiments: string[];
  hints: string[];
  quizzes: QuizQuestion[];
  flags: FlagMission[];
}

export interface HardwareSlot {
  id: string;
  label: string;
  expected_part: string;
  hint: string;
  installed_part: string | null;
  pos: [number, number, number];
  size: [number, number, number];
  accent_hex: string;
}

export interface HardwarePart {
  id: string;
  label: string;
  category: string;
  analogy: string;
  color_hex: string;
}

export interface HardwareScenario {
  id: string;
  title: string;
  subtitle: string;
  theme: string;
  flag: string;
  slots: HardwareSlot[];
  parts: HardwarePart[];
}

export interface SlotValidationResult {
  ok: boolean;
  message: string;
  scenario_completed: boolean;
  unlocked_flag: string | null;
}

export interface ProgressSnapshot {
  xp: number;
  solved_flags: string[];
  solved_quizzes: string[];
}

export interface UiStateSnapshot {
  cwd: string;
  progress: ProgressSnapshot;
  network: NetworkSnapshot;
  modules: LearningModule[];
  hardware_scenarios: HardwareScenario[];
}

export interface SimpleFeedback {
  ok: boolean;
  message: string;
  xp_gained: number;
}
