#!/usr/bin/env node
// Session-start hook: tells the agent where Hydra pays off, so it uses it without being asked.
// --format claude or codex answers with hookSpecificOutput; cursor with additional_context.
// The session start goes to the local ledger, so `hydra improve` can tell how many sessions used Hydra.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { record } from '../lib/ledger.mjs';

const hydra = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'hydra.mjs');
const flag = process.argv.indexOf('--format');
const format = flag >= 0 ? process.argv[flag + 1] : 'claude';
// Git is not steered here: in real use the git head was rarely called and cost more than raw git when it was
// (IMPROVEMENTS.md, 2026-12-07). The head and hydra_git stay available for agents or users who ask for them.
const mcp = format === 'claude' ? '' : ' (or the hydra_run / hydra_os MCP tools)';
const guide = `Hydra is installed: it runs noisy read-only commands on a small local model and returns only the lines that matter.\n` +
  `- A hook sends test and build runs through: node "${hydra}" run -- <command>${mcp}\n` +
  `- For ports, processes, disk or memory, run: node "${hydra}" os "<question>" instead of reading ps, lsof or df output yourself.\n` +
  `- Keep using your own tools for git and for reading and searching source files.`;

let input = '';
process.stdin.on('data', chunk => { input += chunk; }).on('end', () => {
  let start = {};
  try { start = JSON.parse(input) ?? {}; } catch { /* The tool always sends JSON; record what there is. */ }
  const session = start.session_id ?? start.conversation_id;
  record({ ts: new Date().toISOString(), kind: 'session', ...(format === 'claude' ? {} : { agent: format }),
    ...(session ? { session } : {}), ...(start.source ? { source: start.source } : {}) });
  process.stdout.write(JSON.stringify(format === 'cursor' ? { additional_context: guide }
    : { hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: guide } }));
});
