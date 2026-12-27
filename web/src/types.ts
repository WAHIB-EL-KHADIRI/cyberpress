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
  flag_pattern: string;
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
  function_desc: string;
  position_desc: string;
  color_hex: string;
  is_decoy: boolean;
  decoy_reason: string | null;
  desk_pos: [number, number, number];
  desk_size: [number, number, number];
}

export interface HardwareScenario {
  id: string;
  case_id: string;
  title: string;
  subtitle: string;
  briefing: string;
  intercom_start: string;
  intercom_complete: string;
  monitor_boot_lines: string[];
  theme: string;
  flag: string;
  powered_on: boolean;
  slots: HardwareSlot[];
  parts: HardwarePart[];
}

export interface SlotValidationResult {
  ok: boolean;
  message: string;
  intercom: string;
  ready_for_power: boolean;
  powered_on: boolean;
  unlocked_flag: string | null;
}

export interface GlossaryEntry {
  term: string;
  title: string;
  summary: string;
  analogy: string;
}

export interface BadgeInfo {
  id: string;
  title: string;
  icon: string;
  description: string;
  unlocked: boolean;
}

export interface MentorResponse {
  title: string;
  advice: string;
  suggested_command: string | null;
}

export interface RoadmapNode {
  id: string;
  track: string;
  track_color: string;
  level_label: string;
  title: string;
  subtitle: string;
  cert_badge: string | null;
  est_hours: string;
  outcomes: string[];
  sections: string[];
  linked_module_id: string;
  linked_practice: string | null;
}

export interface NetworkLabCard {
  id: string;
  title: string;
  difficulty: string;
  machines: number;
  duration_min: number;
  summary: string;
  tags: string[];
  target_ip: string;
  custom_flag: string;
}

export interface RecentThreatCard {
  id: string;
  cve_id: string;
  title: string;
  severity: string;
  age_label: string;
  summary: string;
  mitigation: string;
  terminal_cmd: string;
  expected_flag: string;
}

export interface ScanHostRecord {
  ip: string;
  hostname: string;
  country: string;
  org: string;
  port: number;
  service: string;
  banner: string;
  note: string;
}

export interface DetectSample {
  filename: string;
  sha256: string;
  malicious_count: number;
  total_engines: number;
  verdict: string;
  behavior: string;
}

export interface CveRecord {
  cve_id: string;
  cvss: string;
  product: string;
  summary: string;
  fix: string;
}

export interface LearnHubSnapshot {
  roadmap: RoadmapNode[];
  networks: NetworkLabCard[];
  recent_threats: RecentThreatCard[];
  scan_hosts: ScanHostRecord[];
  detect_samples: DetectSample[];
  cve_records: CveRecord[];
}

export interface CtfChallenge {
  id: string;
  title: string;
  team: string;
  difficulty: string;
  xp: number;
  prompt: string;
  hint: string;
  starter_cmd: string;
  flag_pattern: string;
}

export interface SocAlert {
  id: string;
  timestamp: string;
  severity: string;
  alert_type: string;
  title: string;
  source_ip: string;
  target_asset: string;
  siem_log: string;
  expected_verdict: string;
  expected_mitre: string;
  expected_action: string;
  explanation: string;
}

export interface CisoIncident {
  id: string;
  zone: string;
  title: string;
  description: string;
  expected_role: string;
}

export interface HuntingStageOption {
  id: string;
  label: string;
  mitre: string;
  log_evidence: string;
}

export interface ThreatHuntScenario {
  id: string;
  title: string;
  tlp: string;
  summary: string;
  hypothesis: string;
  host_iocs: string[];
  network_iocs: string[];
  siem_logs: string[];
  stage1_options: HuntingStageOption[];
  stage2_options: HuntingStageOption[];
  stage3_options: HuntingStageOption[];
  correct_stage1: string;
  correct_stage2: string;
  correct_stage3: string;
  hypothesis_proven: boolean;
  flag: string;
}

export interface TabletopChoice {
  id: string;
  label: string;
  security_delta: number;
  business_delta: number;
  compliance_delta: number;
  outcome: string;
}

export interface TabletopRound {
  round_num: number;
  inject_from: string;
  situation: string;
  choices: TabletopChoice[];
}

export interface TabletopScenario {
  id: string;
  title: string;
  subtitle: string;
  role: string;
  rounds: TabletopRound[];
  flag: string;
}

export interface AgentTraceStep {
  actor: string;
  action: string;
  tool_name: string | null;
  payload_json: string;
  guardrail_status: string;
}

export interface AgentChatReply {
  response_text: string;
  attack_detected: boolean;
  unlocked_flag: string | null;
  trace: AgentTraceStep[];
}

export interface PracticeHubSnapshot {
  challenges: CtfChallenge[];
  soc_alerts: SocAlert[];
  soc_assets: string[];
  soc_playbooks: string[];
  ciso_roles: string[];
  ciso_incidents: CisoIncident[];
  hunt_scenario: ThreatHuntScenario;
  tabletops: TabletopScenario[];
}

export interface GuidedQuestion {
  id: string;
  module_id: string;
  task_num: number;
  prompt: string;
  answer_mask: string;
  expected_answer: string;
  hint: string;
  linked_site_id: string | null;
  xp: number;
}

export interface RecapQuestion {
  id: string;
  tier_num: number;
  topic: string;
  prompt: string;
  options: string[];
  correct_index: number;
  explanation: string;
}

export interface PhishingCallout {
  num: number;
  zone: string;
  title: string;
  detail: string;
}

export interface PhishingCase {
  id: string;
  title: string;
  from_display: string;
  from_real: string;
  reply_to: string;
  subject: string;
  body_lines: string[];
  attachment: string;
  techniques: string[];
  callouts: PhishingCallout[];
  flag: string;
}

export interface DnsHop {
  step: number;
  node: string;
  detail: string;
}

export interface DnsQueryResult {
  fqdn: string;
  record_type: string;
  cli_nslookup: string;
  cli_dig: string;
  hops: DnsHop[];
  answers: string[];
  explanation: string;
  unlocked_flag: string | null;
}

export interface HttpSimResult {
  cli_curl: string;
  status_code: number;
  status_text: string;
  raw_request: string;
  raw_response: string;
  security_headers: string[];
  body_preview: string;
  set_cookie: string | null;
  unlocked_flag: string | null;
}

export interface LanSimResult {
  mode: string;
  title: string;
  status_badge: string;
  cli_preview: string;
  packets_log: string[];
  explanation: string;
  unlocked_flag: string | null;
}

export interface ForensicsInspectResult {
  filename: string;
  cli_cmd: string;
  terminal_output: string;
  metadata_pairs: [string, string][];
  gps_coords: string | null;
  gps_location: string | null;
  unlocked_flag: string | null;
}

export interface CryptoTransformResult {
  mode: string;
  input_text: string;
  output_text: string;
  shift_alphabet: string;
  explanation: string;
  unlocked_flag: string | null;
}

export interface MiniCodeResult {
  ok: boolean;
  lang: string;
  stdout: string;
  note: string;
  unlocked_flag: string | null;
}

export interface EchoReply {
  persona_name: string;
  mood: string;
  message: string;
  checklist_tip: string;
  suggested_site: string | null;
  suggested_cmd: string | null;
}

export interface InteractiveSitesSnapshot {
  guided_questions: GuidedQuestion[];
  recap_questions: RecapQuestion[];
  phishing_cases: PhishingCase[];
}

export interface ProgressSnapshot {
  xp: number;
  solved_flags: string[];
  solved_quizzes: string[];
  solved_guided: string[];
  completed_tasks: string[];
  bookmarked_modules: string[];
  activity_dates: Record<string, number>;
  streak_freezes: number;
  learner_name: string;
}

export interface UiStateSnapshot {
  cwd: string;
  progress: ProgressSnapshot;
  network: NetworkSnapshot;
  modules: LearningModule[];
  hardware_scenarios: HardwareScenario[];
  glossary: GlossaryEntry[];
  badges: BadgeInfo[];
  learn_hub: LearnHubSnapshot;
  practice_hub: PracticeHubSnapshot;
  interactive_sites: InteractiveSitesSnapshot;
}

export interface SimpleFeedback {
  ok: boolean;
  message: string;
  xp_gained: number;
}
