import initWasm, { WasmLabSession } from "./wasm-pkg/siberpress_wasm.js";
import {
  localizeAgentReply,
  localizeCryptoResult,
  localizeDnsResult,
  localizeForensicsResult,
  localizeHttpResult,
  localizeLanResult,
  localizeMiniCodeResult,
  localizeState
} from "./content-en";
import { getLang, type Lang } from "./i18n";
import type {
  AgentChatReply,
  CommandOutput,
  CryptoTransformResult,
  CustomLabConfig,
  DnsQueryResult,
  EchoReply,
  ForensicsInspectResult,
  HttpSimResult,
  LanSimResult,
  MentorResponse,
  MiniCodeResult,
  SimpleFeedback,
  SlotValidationResult,
  UiStateSnapshot
} from "./types";

export class LabBridge {
  private session: WasmLabSession;

  private constructor(session: WasmLabSession) {
    this.session = session;
  }

  static async create(): Promise<LabBridge> {
    await initWasm();
    const session = new WasmLabSession();
    session.set_language(getLang());
    return new LabBridge(session);
  }

  setLanguage(lang: Lang): void {
    this.session.set_language(lang);
  }

  getState(): UiStateSnapshot {
    const raw = JSON.parse(this.session.get_state_json()) as UiStateSnapshot;
    return localizeState(raw, getLang());
  }

  execCommand(line: string): CommandOutput {
    return JSON.parse(this.session.exec_command_json(line)) as CommandOutput;
  }

  autocompleteCommands(): string[] {
    return JSON.parse(this.session.autocomplete_commands_json()) as string[];
  }

  submitFlag(flag: string): SimpleFeedback {
    return JSON.parse(this.session.submit_flag_json(flag)) as SimpleFeedback;
  }

  answerQuiz(quizId: string, selectedIndex: number): SimpleFeedback {
    return JSON.parse(this.session.answer_quiz_json(quizId, selectedIndex)) as SimpleFeedback;
  }

  answerGuidedQuestion(qid: string, answer: string): SimpleFeedback {
    return JSON.parse(
      this.session.answer_guided_question_json(qid, answer)
    ) as SimpleFeedback;
  }

  completeRecap(tierNum: number, scorePct: number): SimpleFeedback {
    return JSON.parse(this.session.complete_recap_json(tierNum, scorePct)) as SimpleFeedback;
  }

  installHardwarePart(
    scenarioId: string,
    slotId: string,
    partId: string
  ): SlotValidationResult {
    return JSON.parse(
      this.session.install_hardware_part_json(scenarioId, slotId, partId)
    ) as SlotValidationResult;
  }

  powerOnHardware(scenarioId: string): SlotValidationResult {
    return JSON.parse(this.session.power_on_hardware_json(scenarioId)) as SlotValidationResult;
  }

  resetHardwareScenario(scenarioId: string): void {
    this.session.reset_hardware_scenario(scenarioId);
  }

  launchNetworkLab(networkId: string): SimpleFeedback {
    return JSON.parse(this.session.launch_network_lab_json(networkId)) as SimpleFeedback;
  }

  runAgentChat(prompt: string): AgentChatReply {
    const raw = JSON.parse(this.session.run_agent_chat_json(prompt)) as AgentChatReply;
    return localizeAgentReply(raw, getLang());
  }

  runDnsSite(rtype: string, sub: string, dom: string): DnsQueryResult {
    const raw = JSON.parse(this.session.run_dns_site_json(rtype, sub, dom)) as DnsQueryResult;
    return localizeDnsResult(raw, getLang());
  }

  runHttpSite(
    method: string,
    path: string,
    hk: string,
    hv: string,
    cookie: string
  ): HttpSimResult {
    const raw = JSON.parse(
      this.session.run_http_site_json(method, path, hk, hv, cookie)
    ) as HttpSimResult;
    return localizeHttpResult(raw, getLang());
  }

  runLanSite(mode: string, broken: boolean, target: string): LanSimResult {
    const raw = JSON.parse(this.session.run_lan_site_json(mode, broken, target)) as LanSimResult;
    return localizeLanResult(raw, getLang());
  }

  runForensicsSite(filename: string): ForensicsInspectResult {
    const raw = JSON.parse(this.session.run_forensics_site_json(filename)) as ForensicsInspectResult;
    return localizeForensicsResult(raw, getLang());
  }

  runCryptoSite(mode: string, text: string, shift: number): CryptoTransformResult {
    const raw = JSON.parse(
      this.session.run_crypto_site_json(mode, text, shift)
    ) as CryptoTransformResult;
    return localizeCryptoResult(raw, getLang());
  }

  runMiniCodeSite(lang: string, code: string): MiniCodeResult {
    const raw = JSON.parse(this.session.run_mini_code_site_json(lang, code)) as MiniCodeResult;
    return localizeMiniCodeResult(raw, getLang());
  }

  runEchoTutor(
    moduleId: string,
    persona: string,
    userPrompt: string,
    lastCmd: string,
    lastOut: string
  ): EchoReply {
    return JSON.parse(
      this.session.run_echo_tutor_json(moduleId, persona, userPrompt, lastCmd, lastOut)
    ) as EchoReply;
  }

  toggleBookmark(moduleId: string): boolean {
    return this.session.toggle_bookmark(moduleId);
  }

  markTaskComplete(taskKey: string, dateStr: string): boolean {
    return this.session.mark_task_complete(taskKey, dateStr);
  }

  recordActivity(dateStr: string): void {
    this.session.record_activity(dateStr);
  }

  setLearnerName(name: string): void {
    this.session.set_learner_name(name);
  }

  getMentorAdvice(moduleId: string, lastCmd: string, lastOut: string): MentorResponse {
    return JSON.parse(
      this.session.get_mentor_advice_json(moduleId, lastCmd, lastOut)
    ) as MentorResponse;
  }

  applyCustomLab(cfg: CustomLabConfig): SimpleFeedback {
    return JSON.parse(this.session.apply_custom_lab_json(JSON.stringify(cfg))) as SimpleFeedback;
  }

  clearCustomLab(): void {
    this.session.clear_custom_lab();
  }

  resetLab(): void {
    this.session.reset_lab();
  }

  resetProgressAll(): void {
    this.session.reset_progress_all();
  }

  exportProgress(): string {
    return this.session.export_progress_json();
  }

  importProgress(json: string): SimpleFeedback {
    return JSON.parse(this.session.import_progress_json(json)) as SimpleFeedback;
  }
}
