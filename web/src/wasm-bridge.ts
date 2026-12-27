import initWasm, { WasmLabSession } from "./wasm-pkg/siberpress_wasm.js";
import type {
  AgentChatReply,
  CommandOutput,
  CustomLabConfig,
  MentorResponse,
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
    return new LabBridge(new WasmLabSession());
  }

  getState(): UiStateSnapshot {
    return JSON.parse(this.session.get_state_json()) as UiStateSnapshot;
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

  launchNetworkLab(networkId: string): SimpleFeedback {
    return JSON.parse(this.session.launch_network_lab_json(networkId)) as SimpleFeedback;
  }

  runAgentChat(prompt: string): AgentChatReply {
    return JSON.parse(this.session.run_agent_chat_json(prompt)) as AgentChatReply;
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
