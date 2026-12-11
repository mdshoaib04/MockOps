import { useEffect, useMemo, useRef, useState } from 'react';
import { Terminal as XTerm } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';
import CodeMirror from '@uiw/react-codemirror';
import { json } from '@codemirror/lang-json';
import { yaml } from '@codemirror/lang-yaml';
import {
  BookOpen,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileCode2,
  Lightbulb,
  Play,
  RotateCcw,
  Terminal,
  XCircle,
} from 'lucide-react';
import type {
  LabCheckResult,
  LabScenario,
  PracticeMode,
  SimulatedEnvironmentState,
} from '../types/interview';
import { executeSimulatedCommand, getTabCompletion } from '../utils/labEngine';
import CidrHelper from './CidrHelper';

type WorkspaceTab = 'terminal' | 'editor' | 'cidr';

interface LabWorkspaceProps {
  scenario: LabScenario;
  mode: PracticeMode;
  configContent: string;
  onConfigChange: (nextValue: string) => void;
  simulatedState: SimulatedEnvironmentState;
  onStateChange: (nextState: SimulatedEnvironmentState) => void;
  onCommandExecuted: (command: string, outputSummary: string) => void;
  labCheckResults: LabCheckResult[];
  onRunChecks: () => void;
  availableScenarios?: LabScenario[];
  onSwitchScenario?: (scenarioId: string) => void;
}

export default function LabWorkspace({
  scenario,
  mode,
  configContent,
  onConfigChange,
  simulatedState,
  onStateChange,
  onCommandExecuted,
  labCheckResults,
  onRunChecks,
  availableScenarios,
  onSwitchScenario,
}: LabWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('terminal');
  const [showReference, setShowReference] = useState(false);

  const termContainerRef = useRef<HTMLDivElement | null>(null);
  const xtermRef = useRef<XTerm | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);

  // Refs so xterm keyboard handler always sees fresh props
  const scenarioRef = useRef(scenario);
  const configRef = useRef(configContent);
  const stateRef = useRef(simulatedState);
  const onCommandExecutedRef = useRef(onCommandExecuted);
  const onStateChangeRef = useRef(onStateChange);

  const inputBufferRef = useRef('');
  const historyRef = useRef<string[]>([]);
  const historyIndexRef = useRef(-1);

  useEffect(() => {
    scenarioRef.current = scenario;
  }, [scenario]);

  useEffect(() => {
    configRef.current = configContent;
  }, [configContent]);

  useEffect(() => {
    stateRef.current = simulatedState;
  }, [simulatedState]);

  useEffect(() => {
    onCommandExecutedRef.current = onCommandExecuted;
  }, [onCommandExecuted]);

  useEffect(() => {
    onStateChangeRef.current = onStateChange;
  }, [onStateChange]);

  const promptPrefix = `engineer@${scenario.initialState.hostname}:${scenario.initialState.cwd}$ `;

  const writePrompt = (term: XTerm, currentScenario: LabScenario) => {
    term.write(
      `\r\n\x1b[38;5;43mengineer@${currentScenario.initialState.hostname}\x1b[0m:\x1b[38;5;39m${currentScenario.initialState.cwd}\x1b[0m$ `
    );
  };

  const runProgrammaticCommand = (commandText: string) => {
    setActiveTab('terminal');
    const term = xtermRef.current;
    if (!term) return;

    // Clear any partial input line first
    if (inputBufferRef.current.length > 0) {
      term.write('\b \b'.repeat(inputBufferRef.current.length));
      inputBufferRef.current = '';
    }

    term.write(`${commandText}\r\n`);
    const result = executeSimulatedCommand(
      commandText,
      scenarioRef.current,
      stateRef.current,
      configRef.current
    );
    if (result.clear) {
      term.clear();
    } else if (result.output) {
      term.write(`${result.output}\r\n`);
    }
    onStateChangeRef.current(result.nextState);
    historyRef.current = [...historyRef.current, commandText];
    historyIndexRef.current = historyRef.current.length;
    onCommandExecutedRef.current(
      commandText,
      result.output.split(/\r?\n/)[0]?.slice(0, 140) ?? ''
    );
    writePrompt(term, scenarioRef.current);
    term.focus();
  };

  // Mount / reset xterm when scenario changes
  useEffect(() => {
    const container = termContainerRef.current;
    if (!container) return;

    const term = new XTerm({
      cursorBlink: true,
      fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
      fontSize: 12.5,
      lineHeight: 1.45,
      theme: {
        background: '#0F172A',
        foreground: '#E2E8F0',
        cursor: '#C084FC',
        selectionBackground: '#1E293B',
      },
      convertEol: true,
    });
    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(container);
    fitAddon.fit();

    xtermRef.current = term;
    fitAddonRef.current = fitAddon;
    inputBufferRef.current = '';
    historyRef.current = [];
    historyIndexRef.current = -1;

    term.writeln(
      `\x1b[1;35mMockOps Local Sandbox\x1b[0m · ${scenario.title}`
    );
    term.writeln(
      `\x1b[90mTarget file: ${scenario.configFilePath}  |  Type 'help' for commands, Tab to autocomplete.\x1b[0m`
    );
    term.write(
      `\x1b[38;5;43mengineer@${scenario.initialState.hostname}\x1b[0m:\x1b[38;5;39m${scenario.initialState.cwd}\x1b[0m$ `
    );

    const replaceInputLine = (nextText: string) => {
      const currentLen = inputBufferRef.current.length;
      if (currentLen > 0) {
        term.write('\b \b'.repeat(currentLen));
      }
      inputBufferRef.current = nextText;
      term.write(nextText);
    };

    const disposable = term.onData((data) => {
      // Enter
      if (data === '\r') {
        const command = inputBufferRef.current.trim();
        term.write('\r\n');
        inputBufferRef.current = '';

        if (command) {
          historyRef.current = [...historyRef.current, command];
          historyIndexRef.current = historyRef.current.length;

          const result = executeSimulatedCommand(
            command,
            scenarioRef.current,
            stateRef.current,
            configRef.current
          );
          if (result.clear) {
            term.clear();
          } else if (result.output) {
            term.write(`${result.output}\r\n`);
          }
          onStateChangeRef.current(result.nextState);
          onCommandExecutedRef.current(
            command,
            result.output.split(/\r?\n/)[0]?.slice(0, 140) ?? ''
          );
        }

        writePrompt(term, scenarioRef.current);
        return;
      }

      // Ctrl+C
      if (data === '\u0003') {
        term.write('^C');
        inputBufferRef.current = '';
        writePrompt(term, scenarioRef.current);
        return;
      }

      // Backspace
      if (data === '\u007F' || data === '\b') {
        if (inputBufferRef.current.length > 0) {
          inputBufferRef.current = inputBufferRef.current.slice(0, -1);
          term.write('\b \b');
        }
        return;
      }

      // Tab autocomplete
      if (data === '\t') {
        const suggestion = getTabCompletion(
          inputBufferRef.current,
          scenarioRef.current
        );
        if (suggestion) {
          replaceInputLine(suggestion);
        }
        return;
      }

      // Up arrow (history previous)
      if (data === '\x1b[A') {
        if (historyRef.current.length > 0 && historyIndexRef.current > 0) {
          historyIndexRef.current -= 1;
          replaceInputLine(historyRef.current[historyIndexRef.current]);
        }
        return;
      }

      // Down arrow (history next)
      if (data === '\x1b[B') {
        if (historyIndexRef.current < historyRef.current.length - 1) {
          historyIndexRef.current += 1;
          replaceInputLine(historyRef.current[historyIndexRef.current]);
        } else {
          historyIndexRef.current = historyRef.current.length;
          replaceInputLine('');
        }
        return;
      }

      // Ignore other ANSI escape sequences
      if (data.startsWith('\x1b')) return;

      // Printable text / paste
      const clean = data.replace(/\r?\n/g, '');
      if (clean) {
        inputBufferRef.current += clean;
        term.write(clean);
      }
    });

    const handleResize = () => {
      try {
        fitAddon.fit();
      } catch {
        // Ignore fit error when container hidden
      }
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      disposable.dispose();
      term.dispose();
      xtermRef.current = null;
      fitAddonRef.current = null;
    };
  }, [scenario.id, scenario.title, scenario.configFilePath, scenario.initialState.hostname, scenario.initialState.cwd]);

  // Refit xterm when switching back to terminal tab
  useEffect(() => {
    if (activeTab === 'terminal') {
      const timer = setTimeout(() => {
        try {
          fitAddonRef.current?.fit();
          xtermRef.current?.focus();
        } catch {
          // No-op
        }
      }, 40);
      return () => clearTimeout(timer);
    }
  }, [activeTab]);

  const editorExtensions = useMemo(() => {
    if (scenario.configLanguage === 'json') return [json()];
    if (scenario.configLanguage === 'yaml') return [yaml()];
    return [];
  }, [scenario.configLanguage]);

  const quickCommands = useMemo(() => {
    const base = ['help', 'pwd', 'ls', `cat ${scenario.configFilePath}`];
    if (scenario.difficulty === 'beginner') {
      if (scenario.domain === 'networking') {
        return [...base, 'ping 10.0.0.10'];
      }
      if (scenario.domain === 'devops') {
        return [...base, 'curl http://127.0.0.1:8080/healthz'];
      }
      return base;
    }
    if (scenario.domain === 'networking') {
      return [...base, 'ip a', 'ip route', 'ss -tulpn', 'dig payments.corp.internal'];
    }
    if (scenario.cloudProvider === 'aws') {
      return [
        ...base,
        'aws ec2 describe-security-groups',
        'aws ec2 describe-route-tables',
        'aws iam list-role-policies',
        'aws s3api get-bucket-policy',
      ];
    }
    if (scenario.cloudProvider === 'azure') {
      return [
        ...base,
        'az network nsg list',
        'az network vnet peering list',
        'kubectl get pods',
        'kubectl get svc',
      ];
    }
    if (scenario.cloudProvider === 'gcp') {
      return [
        ...base,
        'gcloud compute firewall-rules list',
        'gcloud compute networks subnets list',
        'kubectl get pods',
        'kubectl get svc',
      ];
    }
    return [
      ...base,
      'ss -tulpn',
      'docker ps',
      'kubectl get pods',
      'systemctl status metrics-agent',
      'terraform plan',
    ];
  }, [scenario.configFilePath, scenario.domain, scenario.cloudProvider]);

  const passedCount = labCheckResults.filter((r) => r.passed).length;
  const totalChecks = scenario.labChecks.length;
  const isConfigModified = configContent.trim() !== scenario.initialConfig.trim();

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Lab Brief Header */}
      <div className="border-b border-slate-100 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-[#FBCFE8] bg-[#FDF2F8] px-2.5 py-0.5 text-[11px] font-semibold text-[#7E1854]">
                {scenario.topicTag}
              </span>
              {scenario.difficulty === 'beginner' && (
                <span className="rounded-full border border-[#DDD6FE] bg-[#F5F3FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#7C3AED]">
                  Beginner Fresher
                </span>
              )}
              {scenario.cloudProvider !== 'none' && (
                <span className="rounded-full border border-[#DDD6FE] bg-[#F5F3FF] px-2.5 py-0.5 text-[11px] font-semibold uppercase text-[#6D28D9]">
                  {scenario.cloudProvider}
                </span>
              )}
              <span className="font-mono text-[11px] text-slate-400">
                {scenario.configFilePath}
              </span>
            </div>
            <h2 className="mt-2 text-lg font-bold text-slate-900">
              {scenario.title}
            </h2>
          </div>

          {availableScenarios &&
            availableScenarios.length > 1 &&
            onSwitchScenario && (
              <select
                aria-label="Switch lab scenario"
                value={scenario.id}
                onChange={(e) => onSwitchScenario(e.target.value)}
                className="rounded-full border border-slate-200 bg-[#FAF9F6] px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-[#7E1854] focus:outline-none"
              >
                {availableScenarios.map((item) => (
                  <option key={item.id} value={item.id}>
                    Switch Lab: {item.title}
                  </option>
                ))}
              </select>
            )}
        </div>

        <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
          {scenario.summary}
        </p>

        {/* Learn-First Simple Concept Note for Beginner Fresher scenarios */}
        {scenario.simpleConceptNote && (
          <div className="mt-3.5 rounded-xl border border-[#FBCFE8] bg-gradient-to-br from-[#FDF2F8] to-[#F5F3FF]/70 p-4">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#7E1854]">
              <Lightbulb className="h-3.5 w-3.5" />
              Simple Concept Note · Learn First
            </p>
            <h3 className="mt-1 text-sm font-bold text-slate-900">
              {scenario.simpleConceptNote.title}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
              {scenario.simpleConceptNote.analogy}
            </p>
            <p className="mt-2 rounded-lg border border-[#DDD6FE]/80 bg-white/85 px-3 py-1.5 text-[11px] font-semibold text-[#6D28D9]">
              Key takeaway: {scenario.simpleConceptNote.keyTakeaway}
            </p>
          </div>
        )}

        {/* Acceptance criteria */}
        <div className="mt-3 rounded-xl border border-slate-200/80 bg-[#FAF9F6] p-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Acceptance Criteria
          </p>
          <ul className="mt-1.5 space-y-1">
            {scenario.acceptanceCriteria.map((criterion) => (
              <li
                key={criterion}
                className="flex items-start gap-2 text-xs text-slate-700"
              >
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#7E1854]" />
                <span>{criterion}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Tabs & Run Checks Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-[#FAF9F6] px-4 py-2.5">
        <div className="inline-flex rounded-full border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setActiveTab('terminal')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === 'terminal'
                ? 'bg-[#0F172A] text-white'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Terminal className="h-3.5 w-3.5" />
            Terminal
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('editor')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === 'editor'
                ? 'bg-[#7E1854] text-white'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <FileCode2 className="h-3.5 w-3.5" />
            Config Editor
            {isConfigModified && (
              <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('cidr')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === 'cidr'
                ? 'bg-[#7C3AED] text-white'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Calculator className="h-3.5 w-3.5" />
            CIDR Helper
          </button>
        </div>

        <button
          type="button"
          onClick={onRunChecks}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#7E1854] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#6B1246]"
        >
          <Play className="h-3.5 w-3.5" />
          Run Lab Checks
          {labCheckResults.length > 0 && (
            <span className="rounded-full bg-white/20 px-1.5 py-0.5 font-mono text-[10px]">
              {passedCount}/{totalChecks}
            </span>
          )}
        </button>
      </div>

      {/* Main Workspace Area */}
      <div className="p-4">
        {/* Terminal Pane (kept mounted so history persists across tab switches) */}
        <div className={activeTab === 'terminal' ? 'block' : 'hidden'}>
          <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0F172A] shadow-inner">
            <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-3 py-1.5">
              <span className="font-mono text-[11px] text-slate-400">
                {promptPrefix.trim()}
              </span>
              <span className="font-mono text-[10px] text-purple-300">
                xterm · local sandbox
              </span>
            </div>
            <div
              ref={termContainerRef}
              className="h-[300px] w-full px-2 py-2 sm:h-[330px]"
            />
          </div>

          {/* Quick command chips */}
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-slate-400">
              Quick run:
            </span>
            {quickCommands.map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => runProgrammaticCommand(cmd)}
                className="cursor-pointer rounded-full border border-slate-200 bg-[#FAF9F6] px-2.5 py-1 font-mono text-[11px] text-slate-700 transition-colors hover:border-[#7E1854] hover:text-[#7E1854]"
              >
                {cmd}
              </button>
            ))}
          </div>
        </div>

        {/* Config Editor Pane */}
        {activeTab === 'editor' && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                  {scenario.configFilePath}
                </span>
                <span className="text-[11px] text-slate-400">
                  {isConfigModified ? 'Modified locally' : 'Original starter config'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onConfigChange(scenario.initialConfig)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-slate-300 hover:text-slate-900"
              >
                <RotateCcw className="h-3 w-3" />
                Reset Config
              </button>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 text-xs">
              <CodeMirror
                value={configContent}
                height="310px"
                extensions={editorExtensions}
                onChange={(val) => onConfigChange(val)}
                basicSetup={{
                  lineNumbers: true,
                  foldGutter: false,
                  highlightActiveLine: true,
                }}
              />
            </div>
            <p className="text-[11px] text-slate-500">
              Tip: Your interviewer watches config edits live. Click{' '}
              <strong className="text-slate-700">Run Lab Checks</strong> after editing
              to validate all assertions.
            </p>
          </div>
        )}

        {/* CIDR Helper Pane */}
        {activeTab === 'cidr' && <CidrHelper />}

        {/* Lab Check Results */}
        {labCheckResults.length > 0 && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-slate-900">
                Verification Results
              </p>
              <span
                className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                  passedCount === totalChecks
                    ? 'border-[#DDD6FE] bg-[#F5F3FF] text-[#6D28D9]'
                    : 'border-amber-200 bg-amber-50 text-amber-800'
                }`}
              >
                {passedCount}/{totalChecks} Checks Passed
              </span>
            </div>
            <ul className="mt-2.5 space-y-2">
              {labCheckResults.map((res) => (
                <li
                  key={res.id}
                  className={`flex items-start gap-2.5 rounded-lg border px-3 py-2 text-xs ${
                    res.passed
                      ? 'border-[#DDD6FE] bg-white text-slate-800'
                      : 'border-rose-200/80 bg-rose-50/50 text-slate-800'
                  }`}
                >
                  {res.passed ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7C3AED]" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  )}
                  <div>
                    <p className="font-semibold">{res.label}</p>
                    {!res.passed && (
                      <p className="mt-0.5 text-[11px] text-rose-700">
                        {res.message}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Study & Drill or Beginner Reference Drawer */}
        {(mode === 'study' || scenario.difficulty === 'beginner') && (
          <div className="mt-4 rounded-xl border border-[#DDD6FE] bg-[#F5F3FF]/50">
            <button
              type="button"
              onClick={() => setShowReference((prev) => !prev)}
              className="flex w-full cursor-pointer items-center justify-between px-4 py-2.5 text-left text-xs font-bold text-[#6D28D9]"
            >
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="h-4 w-4" />
                Step-by-Step Reference Guide &amp; Key Concepts
              </span>
              {showReference ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
            {showReference && (
              <div className="border-t border-[#DDD6FE]/70 px-4 py-3 text-xs text-slate-700">
                <p className="font-semibold text-slate-900">Recommended Steps:</p>
                <ol className="mt-1.5 list-decimal space-y-1 pl-4">
                  {scenario.referenceApproach.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
                <p className="mt-3 font-semibold text-slate-900">
                  Key Concepts Interviewers Listen For:
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {scenario.keyConcepts.map((kw) => (
                    <span
                      key={kw}
                      className="rounded-full border border-[#DDD6FE] bg-white px-2.5 py-0.5 font-mono text-[11px] text-[#6D28D9]"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
