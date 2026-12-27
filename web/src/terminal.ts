import { FitAddon } from "@xterm/addon-fit";
import { Terminal } from "@xterm/xterm";
import "@xterm/xterm/css/xterm.css";

import { t } from "./i18n";
import type { CommandOutput } from "./types";

export class LabTerminal {
  private term: Terminal;
  private fitAddon: FitAddon;
  private buffer = "";
  private history: string[] = [];
  private historyIdx = -1;
  private cwd = "/home/student";
  private autocomplete: string[];
  private onExecute: (line: string) => CommandOutput;

  constructor(
    container: HTMLElement,
    autocomplete: string[],
    onExecute: (line: string) => CommandOutput
  ) {
    this.autocomplete = autocomplete;
    this.onExecute = onExecute;
    this.term = new Terminal({
      cursorBlink: true,
      fontFamily: "'IBM Plex Mono', 'Roboto Mono', monospace",
      fontSize: 13,
      lineHeight: 1.4,
      theme: {
        background: "#0f0d0a",
        foreground: "#f4f2e6",
        cursor: "#004cff",
        selectionBackground: "rgba(0, 76, 255, 0.35)",
        green: "#22c55e",
        red: "#dd2c1e",
        yellow: "#ffbf00",
        blue: "#38bdf8"
      }
    });
    this.fitAddon = new FitAddon();
    this.term.loadAddon(this.fitAddon);
    this.term.open(container);
    this.fitAddon.fit();

    window.addEventListener("resize", () => this.fit());

    this.term.writeln(
      t(
        "\x1b[1;34mSiberPress Virtual Shell v4.1\x1b[0m — Rust WASM Sandbox (21 Modules · 0 Limits · 0 Bytes Sent Out)",
        "\x1b[1;34mSiberPress Virtual Shell v4.1\x1b[0m — Rust WASM Sandbox (21 Modul · 0 Limit · 0 Byte ke Luar)"
      )
    );
    this.term.writeln(
      t(
        "Type \x1b[33mhelp\x1b[0m for commands, press \x1b[33mTab\x1b[0m to autocomplete, or click any green command chip on the left.\r\n",
        "Ketik \x1b[33mhelp\x1b[0m untuk daftar perintah, tekan \x1b[33mTab\x1b[0m untuk autocomplete, atau klik chip eksperimen di kiri.\r\n"
      )
    );
    this.prompt();

    this.term.onData((data) => this.handleInput(data));
  }

  fit(): void {
    try {
      this.fitAddon.fit();
    } catch {
      // Ignore fit calls when terminal pane is hidden
    }
  }

  runProgrammatic(cmd: string): void {
    this.clearCurrentInput();
    this.buffer = cmd;
    this.term.write(cmd);
    this.commitLine();
    this.term.focus();
  }

  private prompt(): void {
    const shortCwd = this.cwd.replace("/home/student", "~");
    this.term.write(`\x1b[32mstudent@siberpress\x1b[0m:\x1b[34m${shortCwd}\x1b[0m$ `);
  }

  private handleInput(data: string): void {
    if (data === "\r") {
      this.commitLine();
      return;
    }

    if (data === "\u007f") {
      if (this.buffer.length > 0) {
        this.buffer = this.buffer.slice(0, -1);
        this.term.write("\b \b");
      }
      return;
    }

    if (data === "\u000c") {
      this.term.clear();
      this.prompt();
      this.term.write(this.buffer);
      return;
    }

    if (data === "\t") {
      const lower = this.buffer.toLowerCase();
      if (!lower) return;
      const match = this.autocomplete.find((c) => c.toLowerCase().startsWith(lower));
      if (match) {
        this.clearCurrentInput();
        this.buffer = match;
        this.term.write(match);
      }
      return;
    }

    if (data === "\x1b[A") {
      if (this.history.length === 0) return;
      if (this.historyIdx < this.history.length - 1) {
        this.historyIdx += 1;
      }
      const prev = this.history[this.history.length - 1 - this.historyIdx];
      this.clearCurrentInput();
      this.buffer = prev;
      this.term.write(prev);
      return;
    }

    if (data === "\x1b[B") {
      if (this.historyIdx <= 0) {
        this.historyIdx = -1;
        this.clearCurrentInput();
        this.buffer = "";
        return;
      }
      this.historyIdx -= 1;
      const next = this.history[this.history.length - 1 - this.historyIdx];
      this.clearCurrentInput();
      this.buffer = next;
      this.term.write(next);
      return;
    }

    if (data >= " " && !data.startsWith("\x1b")) {
      const clean = data.replace(/[\r\n]/g, "");
      this.buffer += clean;
      this.term.write(clean);
    }
  }

  private clearCurrentInput(): void {
    for (let i = 0; i < this.buffer.length; i++) {
      this.term.write("\b \b");
    }
  }

  private commitLine(): void {
    const line = this.buffer.trim();
    this.term.write("\r\n");
    this.buffer = "";
    this.historyIdx = -1;

    if (line.length > 0) {
      this.history.push(line);
      const out = this.onExecute(line);
      this.cwd = out.cwd;
      if (out.clear_screen) {
        this.term.clear();
      } else if (out.stdout.length > 0) {
        const formatted = colorizeOutput(out.stdout).replace(/\n/g, "\r\n");
        this.term.writeln(formatted);
      }
    }

    this.prompt();
  }
}

function colorizeOutput(text: string): string {
  return text
    .replace(/FLAG\{[^}]+\}/g, (m) => `\x1b[1;32m${m}\x1b[0m`)
    .replace(/FILTERED\/BLOCKED|Error 1003|BLOCKED|ROGUE MINER!|error\[E0382\]/g, (m) => `\x1b[1;31m${m}\x1b[0m`)
    .replace(/OPEN \[ALERT\]|IDS WARNING|BERBAHAYA|WARN|RED TEAM TEMUAN #\d/g, (m) => `\x1b[1;33m${m}\x1b[0m`)
    .replace(/\[BLUE TEAM[^\]]*\]|\[OK\]|\[AMAN \/ PATCHED\]/g, (m) => `\x1b[1;32m${m}\x1b[0m`);
}
