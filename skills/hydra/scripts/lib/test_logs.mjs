import { existsSync } from 'node:fs';
import path from 'node:path';
import { run } from './exec.mjs';
import { Unavailable } from './runtime.mjs';

const PASS_THROUGH = 800;
const MAX_CANDIDATES = 60;
const MAX_CITED = 12;
const WHOLE_REGIONS = 2000;
// The command as the agent typed it, minus the program's directory: a long venv or toolchain path
// costs tokens on every reply and tells the agent nothing it does not know.
export const label = cmd => cmd.replace(/^(?:"[^"]*[\\/]|[^\s"]*[\\/])([^\s"\\/]+)"?/, '$1');
// Colour codes and the prefixes CI runners put on each line (timestamps, BuildKit step markers,
// GitLab section markers) are removed before matching. Output always keeps the original line.
const ANSI = /\x1b\[[0-9;?]*[A-Za-z]/g;
const CI_PREFIX = /^(?:\[?\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:[.,]\d+)?(?:Z|[+-]\d{2}:?\d{2})?\]?\s?|#\d+ \d+\.\d+ |section_(?:start|end):\d+:[\w-]+\r)+/;
const bare = line => line.replace(ANSI, '').replace(CI_PREFIX, '').replace(/\r$/, '');
// Numbered headers ("1) test name") are how Mocha, RSpec, PHPUnit and ExUnit open each failure.
// A header token may follow whitespace or a bracket/equals sign: "[ERROR]", "[FAIL]", "==41==ERROR".
const FAILURE_HEADER = /(?:^|[\s[(=])(?:FAIL(?:ED)?|[●•]|✘ \[fail\]:|not\s+ok\b|error(?:\[E\d+\]| TS\d+)?|[A-Za-z_][\w.$]*(?:Error|Exception)(?: \[\w+\])?\s*:|panic(?:ked at|:\s)|WARNING: DATA RACE|timed out\b|assert\s|assertion\s|Expected:|Received:|actual:|- Snapshot|[-+]\s|--- FAIL:|____+\s+\w+)|^\s*(?:left|right)\s*:|^\s*\d+\)\s+\S/i;
// Case-sensitive headers: failure markers at the start of a line, lint rule codes (ruff, pylint,
// shellcheck), a Timeout banner, and a diagnostic title ruled off with heavy box lines (Biome).
const MARKED_HEADER = /^\s*[✖✘✗×⨯]\s|(?:^\s*|\^-*\^?\s|:\s)[A-Z]{1,3}\d{3,5}\b(?: \[\*\]| \((?:error|warning|info|style)\))?[:\s]|(?:^|\s)Timeout(?:\s|$)|\s━{5,}\s*$/;
const isHeader = text => FAILURE_HEADER.test(text) || MARKED_HEADER.test(text);
const LAUNCH_ERROR = /(?:\bnot found\b|\bis not recognized\b|\bNo module named\b|\bCannot find module\b|\bMissing script:|\bENOENT\b|\bERR_MODULE_NOT_FOUND\b)/i;
const SOURCE_EXT = 'ts|tsx|js|jsx|mjs|cjs|py|rs|go|java|kt|kts|scala|groovy|c|cc|cpp|cxx|h|hpp|cs|fs|swift|rb|php|ex|exs|erl|dart|hs|ml|mli|jl|zig|lua|R|pl|pm|t|sh|bash|bats|tf|svelte|vue';
// A source location: file:N, file(N) or file(N,M) (MSVC, tsc), file", line N (Python, OCaml),
// file:line N (.NET), file line N (shellcheck, Perl, Terraform, Bats), file N:M (Dart).
const LOCATION = `[\\w\\-./\\\\]+\\.(?:${SOURCE_EXT})(?::\\d+|\\(\\d+(?:,\\d+)?\\)|",? line \\d+|:line \\d+|,? line \\d+)|[\\w\\-./\\\\]+\\.dart \\d+:\\d+|"[^"\\n]+\\.(?:${SOURCE_EXT})",? line \\d+`;
const USER_STACK = new RegExp(LOCATION);
// A frame or diagnostic printed as a location on its own line (Go, Rust backtraces, Julia, rustc "-->").
const LOCATION_ONLY = new RegExp(`^\\s*(?:at\\s+|@\\s+|-->\\s+|└─\\s+)?(?:file://)?[A-Za-z]?:?(?:${LOCATION})`);
// Frames inside language runtimes, toolchains and test libraries, never the user's code.
const IGNORE_STACK = new RegExp([
  /node_modules|site-packages|\.cargo\/registry|internal\/process|\bnode:internal\/|\bat <anonymous>:\d+|\(<anonymous>:\d+/,
  /\/usr\/(?:local\/)?lib\/python|\/lib\/python|[\\/]Python[\d.]*[\\/](?:[\d.]+[\\/]x64[\\/])?Lib[\\/]/,
  /[\\/][Gg]o(?:-[\d.]+)?[\\/](?:[\d.]+[\\/](?:x64[\\/])?)?src[\\/][a-z]+[\\/]|\/rustc\/[0-9a-f]{7,}\//,
  /\borg\.junit\.|\bjava\.base\/|\bjdk\.internal\.|(?:^|\s)at (?:System|Microsoft|Xunit|NUnit)\./,
  /jsr\.io\/@std\/|deno\.land\/std|[\\/]gems[\\/][\w.-]+-\d+\.\d+[\w.]*[\\/]|[\\/]lib[\\/]ruby[\\/]\d/,
  /(?:^|[\s(])(?:\.\.\/)?(?:sysdeps|csu)\/|\/lib\/\w+-linux-gnu\/|(?:^|\s)\/usr\/(?:local\/)?include\/|\\(?:Microsoft Visual Studio|Windows Kits)\\/,
  /[\\/]zig[\\/](?:lib[\\/])?std[\\/]|[\\/]julia[\\/](?:stdlib|base)[\\/]|(?:^|\s)(?:package:(?:flutter|flutter_test|matcher|test_api|test_core|stack_trace)\/|dart:[a-z_]+[\s/])/,
  /(?:Raised at|Called from|Re-raised at) (?:Stdlib|Alcotest|Camlinternal)\w*/,
].map(re => re.source).join('|'));
// Count and status lines of a passing run; per-test "ok" or "PASSED" lines are not a summary.
const PASS_SUMMARY = /(?:passed|tests? passed|\bok\b|success|finished in|^\s*Ran\s+\d+\s+tests?\b|\b\d+\s+(?:passing|pending)\b|\btest result:|\b(?:pass|fail(?:ures|ed)?|tests?|suites|cancelled|skipped|todo)\s*[: ]\s*\d+)/i;
const PER_TEST = /\.\.\.\s*(?:ok|PASSED)\b|\bPASSED\s+\[\s*\d+%\]|^\s*[✓✔√]\s|^\s*ok \d+ /;
const DIAGNOSTIC_NOTE = /^\s*= (?:note|help): /;
// Never failure evidence: cargo's right-aligned status lines (whose "[unoptimized + debuginfo]" would
// otherwise read as a diff line), a passing test's own line, and Rust's backtrace hint.
const CARGO_STATUS = /^\s*(?:Compiling|Finished|Running|Doc-tests|Checking|Fresh|Downloaded|Downloading|Updating|Locking|Blocking|Building)\s/;
const NOT_EVIDENCE = text => CARGO_STATUS.test(text) || PER_TEST.test(text) || /^note: run with `RUST_BACKTRACE=/.test(text);
// A rule line: Catch2 frames test titles with them, PHPStan frames its tables.
const RULE = /^\s*(?:[-=~─━]{20,}|-{3,}(?:\s+-{3,})+)\s*$/;

const SYSTEM = `You select verbatim evidence for test failures or build errors. Each line has its line number in brackets [N].
Reply with JSON:
- lines: array of line numbers in brackets showing the failure headers, assertion diffs, and source locations.`;

const SCHEMA = {
  type: 'object',
  properties: {
    lines: { type: 'array', items: { type: 'integer' }, maxItems: MAX_CITED },
  },
  required: ['lines'],
};

// Heuristic identification of test failures, assertion diffs, and source lines.
// Each candidate says whether it is essential: shown even when the model does not cite it.
export function extractFailureCandidates(logText) {
  const lines = logText.split('\n');
  const plain = lines.map(bare);
  const ignored = plain.map(text => IGNORE_STACK.test(text) || NOT_EVIDENCE(text));
  const candidateRanks = new Map();
  const essential = new Set();
  const nearFailure = new Set();
  const headers = [];
  const add = (index, rank, key = false) => {
    if (ignored[index]) return;
    candidateRanks.set(index, Math.max(rank, candidateRanks.get(index) || 0));
    if (key) essential.add(index);
  };

  for (let i = 0; i < lines.length; i++) {
    if (!ignored[i] && (isHeader(plain[i]) || LAUNCH_ERROR.test(plain[i]))) {
      headers.push(i);
      add(i, 4, true);
      for (let j = Math.max(0, i - 1); j <= Math.min(lines.length - 1, i + 5); j++) {
        add(j, 2);
      }
      // A header ending in a colon ("panicked at src/x.rs:4:9:", "Error Message:") prints its message next.
      if (/:\s*$/.test(plain[i])) {
        let next = i + 1;
        while (next < lines.length && next <= i + 2 && !plain[next].trim()) next++;
        if (next < lines.length && plain[next].trim()) add(next, 4, true);
      }
      for (let j = Math.max(0, i - 10); j <= Math.min(lines.length - 1, i + 20); j++) nearFailure.add(j);
    }
  }
  for (let i = 0; i < lines.length; i++) {
    // rustc's "= note:" and "= help:" lines close a diagnostic (the lint name, the fix).
    if (!ignored[i] && DIAGNOSTIC_NOTE.test(plain[i])) add(i, nearFailure.has(i) ? 4 : 1, true);
    if (ignored[i] || !USER_STACK.test(plain[i])) continue;
    // A failure's own source location ranks with its header, so a log with more failures
    // than the budget keeps whole failures rather than only the headers of more of them.
    const rank = nearFailure.has(i) ? 4 : 1;
    add(i, rank, true);
    // A location on its own line belongs to the function or diagnostic printed just above it
    // (Go and Rust frames, rustc and ruff "-->" lines, esbuild locations).
    if (LOCATION_ONLY.test(plain[i])) {
      let p = i - 1;
      while (p >= i - 2 && p >= 0 && !plain[p].trim()) p--;
      if (p >= 0 && plain[p].trim() && !USER_STACK.test(plain[p]) && !/^\s*at\s/.test(plain[p])) add(p, rank, true);
    }
  }
  // A title between two rule lines (a Catch2 test name, a PHPStan file header) and the table
  // rows under it belong to the failure that follows them.
  for (let j = 0; j < lines.length; j++) {
    if (!RULE.test(plain[j])) continue;
    let k = j + 1;
    while (k < lines.length && k <= j + 4 && plain[k].trim() && !RULE.test(plain[k])) k++;
    if (k === j + 1 || k > j + 3 || k >= lines.length || !RULE.test(plain[k])) continue;
    let r = k + 1;
    while (r < lines.length && r <= k + 20 && plain[r].trim() && !RULE.test(plain[r])) r++;
    const table = r > k + 1 && r < lines.length && RULE.test(plain[r]);
    const end = table ? r : k;
    if (!headers.some(h => h > k && h <= end + 12)) continue;
    for (let t = j + 1; t < k; t++) add(t, 4, true);
    if (table) for (let t = k + 1; t < r; t++) add(t, 4, true);
  }

  // Trailing summary lines always keep a place: they carry the failure count the budget cannot.
  // A per-test "FAILED path::name" line is a failure, not a count, so it competes for the budget.
  const summary = [];
  for (let i = Math.max(0, lines.length - 8); i < lines.length; i++) {
    if (/(?:failed|passed|errors|finished in|Test Files|Tests\s+\d+)/i.test(plain[i]) && !/^FAILED \S+::/.test(plain[i]) && !ignored[i]) {
      summary.push(i);
      candidateRanks.delete(i);
    }
  }

  // The budget belongs to failure evidence first, rather than the first incidental trace lines.
  // Restore source order after selection so line numbers and verbatim context remain unchanged.
  return Array.from(candidateRanks.keys())
    .sort((a, b) => candidateRanks.get(b) - candidateRanks.get(a) || a - b)
    .slice(0, MAX_CANDIDATES - summary.length)
    .concat(summary)
    .sort((a, b) => a - b)
    .map(idx => ({ id: idx + 1, text: lines[idx], essential: essential.has(idx) }));
}

// A path with at least one directory: src/a.ts, .claude/worktrees/x/apps/b.html, C:\ci\c.py.
const PATH_TOKEN = /(?:[A-Za-z]:)?(?:[\w.@+-]+[\\/])+[\w.@+-]+/g;
const hasPath = line => new RegExp(PATH_TOKEN.source).test(line);

/** The same failure printed once per copy of a file (agent worktrees, vendored or duplicated packages): a block
 * that starts at a line naming a path, and repeats an earlier block word for word once paths are set aside, keeps
 * only that first line, which still names its own path. Line numbers stay in the comparison, so the same error
 * at different lines is never merged, and nothing is merged unless the whole block repeats. */
export function collapseRepeats(text) {
  const lines = text.split('\n'), kept = [], seen = new Set();
  let shortened = 0;
  for (let i = 0; i < lines.length;) {
    if (!hasPath(lines[i])) { kept.push(lines[i]); i++; continue; }
    let end = i + 1;
    while (end < lines.length && !hasPath(lines[end]) && end - i < 30) end++;
    const block = lines.slice(i, end);
    const key = block.map(line => line.replace(PATH_TOKEN, '<path>')).join('\n');
    if (block.length > 1 && seen.has(key)) { kept.push(block[0]); shortened++; }
    else { seen.add(key); kept.push(...block); }
    i = end;
  }
  return { text: kept.join('\n'), shortened };
}

// A diff line as Vitest, Jest and difflib print them: "+ value", "- value", or a bare "+"/"-" for an empty line.
const DIFF_LINE = /^\s*[-+](?:\s|$)/;
const LONG_DIFF = 16;
const DIFF_KEEP = 6;
// A quoted value in an assertion message ("not to contain '${env:'"); a value cut short with an ellipsis is skipped.
const QUOTED = /'([^'\n]{3,}?)'|"([^"\n]{3,}?)"/g;

/** A long value printed whole as one side of a diff (Vitest and Jest print the entire received string as "+" lines
 * when a not.toContain or a toEqual on a long string fails) keeps its first lines and every line holding text the
 * failure names: a line of the other side when that side is short, or a quoted value in the assertion message just
 * above. The rest is withheld and counted, so one long value cannot use up the budget meant for the other failures.
 * Runs of at most LONG_DIFF lines, and runs whose two sides are both long, are a real line-by-line diff and stay whole. */
export function trimLongDiffs(text) {
  const lines = text.split('\n'), kept = [];
  let withheld = 0;
  for (let i = 0; i < lines.length;) {
    if (!DIFF_LINE.test(bare(lines[i]))) { kept.push(lines[i]); i++; continue; }
    let end = i;
    while (end < lines.length && DIFF_LINE.test(bare(lines[end]))) end++;
    const run = lines.slice(i, end);
    const sign = line => bare(line).trimStart()[0];
    const plus = run.filter(line => sign(line) === '+'), minus = run.filter(line => sign(line) === '-');
    const longSide = plus.length > minus.length ? '+' : '-', shortSide = longSide === '+' ? minus : plus;
    if (run.length <= LONG_DIFF || shortSide.length > DIFF_KEEP) { kept.push(...run); i = end; continue; }
    const needles = shortSide.map(line => bare(line).trimStart().slice(1).trim()).filter(value => value.length >= 3);
    for (const line of lines.slice(Math.max(0, i - 8), i)) {
      for (const match of bare(line).matchAll(QUOTED)) {
        const value = match[1] ?? match[2];
        if (!value.endsWith('…')) needles.push(value);
      }
    }
    let seen = 0;
    for (const line of run) {
      if (sign(line) !== longSide) { kept.push(line); continue; }
      seen++;
      if (seen <= DIFF_KEEP || needles.some(needle => line.includes(needle))) kept.push(line);
      else withheld++;
    }
    i = end;
  }
  return { text: kept.join('\n'), withheld };
}

export async function digest({ cmd, out = '', err = '', exitCode = 0 }, chat) {
  const rawText = (out + (err ? (out ? '\n' : '') + err : '')).trimEnd();
  const rawChars = rawText.length;

  // Short output passes through verbatim with no model call. A short pass needs no command line:
  // the agent knows what it ran, and the line would cost more than the output it labels.
  if (rawChars <= PASS_THROUGH) {
    return {
      // The agent knows what it ran; the exit code is the one fact the output may not show.
      text: exitCode !== 0 ? `(exit ${exitCode})\n${rawText}` : rawText || '(no output)',
      rawChars,
      exitCode,
    };
  }

  // Passing tests with large output (e.g. verbose logs): summarize pass status
  if (exitCode === 0) {
    const lines = rawText.split('\n');
    const summaryLines = lines
      .filter(l => PASS_SUMMARY.test(bare(l)) && !PER_TEST.test(bare(l)))
      .slice(-8)
      .join('\n');
    return {
      text: `$ ${label(cmd)} (exit 0)\nAll tests passed.\n${summaryLines ? `${summaryLines}\n` : ''}(Verbose output withheld)`,
      rawChars,
      exitCode,
    };
  }

  // Failing tests or compiler errors: extract high-signal failure regions
  const { text: collapsedText, shortened } = collapseRepeats(rawText);
  const { text: failureText, withheld } = trimLongDiffs(collapsedText);
  const head = `$ ${label(cmd)} (exit ${exitCode})` +
    (shortened ? `\n(${shortened} repeated failure blocks shown by their first line only)` : '') +
    (withheld ? `\n(${withheld} lines of long diff values withheld)` : '');
  const candidates = extractFailureCandidates(failureText);
  if (!candidates.length) {
    // Unknown runners commonly print setup first and the actual termination reason last.
    const lines = failureText.split('\n');
    const indices = new Set([...lines.slice(0, 3).map((_, i) => i), ...lines.slice(-12).map((_, i) => Math.max(0, lines.length - 12) + i)]);
    const excerpt = [...indices].sort((a, b) => a - b).map(i => lines[i]).join('\n');
    return {
      text: `${head}\n${excerpt}\n(... ${lines.length - indices.size} lines withheld)`,
      rawChars,
      exitCode,
    };
  }

  // Failure regions this small cost less to return whole than to have the model cut down, and whole is always complete.
  const regions = candidates.map(c => c.text);
  if (regions.length && regions.join('\n').length <= WHOLE_REGIONS) {
    return { text: `${head}\n${regions.join('\n')}`, rawChars, exitCode };
  }

  const numbered = candidates.map(c => `[${c.id}] ${c.text}`).join('\n');
  let reply;
  try {
    reply = await chat({
      system: SYSTEM,
      user: `${numbered}\n\nSelect failure evidence:`,
      schema: SCHEMA,
    });
  } catch (e) {
    if (e instanceof Unavailable) throw e;
  }

  const citedIds = new Set(
    (Array.isArray(reply?.lines) ? reply.lines : []).filter(id => Number.isInteger(id)),
  );

  let evidenceLines;
  if (citedIds.size > 0) {
    evidenceLines = candidates
      .filter(c => citedIds.has(c.id) || c.essential)
      .map(c => c.text);
  }
  if (!evidenceLines || evidenceLines.length === 0) {
    // If model cited nothing or invalid lines, show the top candidate lines
    evidenceLines = candidates.slice(0, 12).map(c => c.text);
  }

  const text = `${head}\n${evidenceLines.join('\n')}`;
  return { text, rawChars, exitCode };
}

export async function gather(question, cwd, chat) {
  let cmd = 'npm';
  let argv = ['test'];
  if (existsSync(path.join(cwd, 'Cargo.toml'))) {
    cmd = 'cargo';
    argv = ['test'];
  } else if (existsSync(path.join(cwd, 'go.mod'))) {
    cmd = 'go';
    argv = ['test', './...'];
  } else if (existsSync(path.join(cwd, 'pytest.ini')) || existsSync(path.join(cwd, 'tests'))) {
    cmd = 'pytest';
    argv = [];
  }
  const res = await run(cmd, argv, cwd);
  const fullCmd = [cmd, ...argv].join(' ');
  const combined = (res.out + (res.err ? '\n' + res.err : '')).trimEnd();
  return [{ cmd: fullCmd, out: combined }];
}
