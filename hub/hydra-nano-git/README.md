---
language:
- en
license: apache-2.0
library_name: transformers
pipeline_tag: text-generation
base_model: Qwen/Qwen3.5-0.8B
base_model_relation: finetune
tags:
- hydra
- coding-agent
- tool-use
- function-calling
- git
- read-only
- local-inference
- gguf
- llama.cpp
model-index:
- name: Hydra Nano
  results:
  - task:
      type: text-generation
      name: Read-only Git probe planning and evidence selection
    dataset:
      type: hydra/git1
      name: git1 (sealed, 1,000 tasks)
    metrics:
    - type: accuracy
      name: Solved
      value: 96.3
    - type: accuracy
      name: Solved, usage-weighted
      value: 96.17
  - task:
      type: text-generation
      name: Code search term planning (Files head)
    dataset:
      type: hydra/files-holdout
      name: Files holdout (1,000 tasks)
    metrics:
    - type: accuracy
      name: Solved
      value: 98.0
  - task:
      type: text-generation
      name: File slicing (Read head)
    dataset:
      type: hydra/read-holdout
      name: Read holdout (1,000 tasks)
    metrics:
    - type: accuracy
      name: Solved
      value: 98.2
  - task:
      type: text-generation
      name: Test and build log digestion (Test head)
    dataset:
      type: hydra/test-holdout2
      name: Test holdout 2 (1,000 tasks)
    metrics:
    - type: accuracy
      name: Solved
      value: 97.5
  - task:
      type: text-generation
      name: Read-only OS inspection planning (OS head)
    dataset:
      type: hydra/os-holdout
      name: OS holdout (1,000 tasks, synthetic probe outputs)
    metrics:
    - type: accuracy
      name: Solved
      value: 100.0
  - task:
      type: text-generation
      name: All five heads, fresh wordings
    dataset:
      type: hydra/holdout3
      name: Holdout 3 (10,000 tasks, 2,000 per head)
    metrics:
    - type: accuracy
      name: Solved, all heads
      value: 97.87
    - type: accuracy
      name: Solved, Git
      value: 97.2
    - type: accuracy
      name: Solved, Files
      value: 98.1
    - type: accuracy
      name: Solved, Read
      value: 97.55
    - type: accuracy
      name: Solved, Test
      value: 97.5
    - type: accuracy
      name: Solved, OS
      value: 99.0
  - task:
      type: text-generation
      name: Function calling (BFCL v4, non-live AST)
    dataset:
      type: gorilla-llm/Berkeley-Function-Calling-Leaderboard
      name: BFCL v4 non-live
    metrics:
    - type: accuracy
      name: Non-live AST accuracy
      value: 73.77
    - type: accuracy
      name: Irrelevance detection
      value: 42.5
    source:
      name: Hydra public benchmarks (bfcl-eval 2026.3.23)
      url: https://github.com/rahul05ranjan/hydra/tree/main/evals/public
  - task:
      type: text-generation
      name: Function calling (BFCL v4, live AST)
    dataset:
      type: gorilla-llm/Berkeley-Function-Calling-Leaderboard
      name: BFCL v4 live
    metrics:
    - type: accuracy
      name: Live AST accuracy
      value: 65.51
    - type: accuracy
      name: Irrelevance detection
      value: 27.49
    - type: accuracy
      name: Relevance detection
      value: 93.75
    source:
      name: Hydra public benchmarks (bfcl-eval 2026.3.23)
      url: https://github.com/rahul05ranjan/hydra/tree/main/evals/public
  - task:
      type: text-generation
      name: Function calling (BFCL v4, multi-turn)
    dataset:
      type: gorilla-llm/Berkeley-Function-Calling-Leaderboard
      name: BFCL v4 multi-turn
    metrics:
    - type: accuracy
      name: Multi-turn accuracy
      value: 3.0
    source:
      name: Hydra public benchmarks (bfcl-eval 2026.3.23)
      url: https://github.com/rahul05ranjan/hydra/tree/main/evals/public
  - task:
      type: text-generation
      name: Multiple-choice knowledge (MMLU, 0-shot)
    dataset:
      type: cais/mmlu
      name: MMLU
    metrics:
    - type: accuracy
      value: 49.23
    source:
      name: lm-evaluation-harness 0.4.13
      url: https://github.com/rahul05ranjan/hydra/tree/main/evals/public
  - task:
      type: text-generation
      name: Science reasoning (ARC-Challenge, 0-shot)
    dataset:
      type: allenai/ai2_arc
      name: ARC-Challenge
      config: ARC-Challenge
    metrics:
    - type: acc_norm
      value: 38.31
    source:
      name: lm-evaluation-harness 0.4.13
      url: https://github.com/rahul05ranjan/hydra/tree/main/evals/public
  - task:
      type: text-generation
      name: Commonsense completion (HellaSwag, 0-shot)
    dataset:
      type: Rowan/hellaswag
      name: HellaSwag
    metrics:
    - type: acc_norm
      value: 49.89
    source:
      name: lm-evaluation-harness 0.4.13
      url: https://github.com/rahul05ranjan/hydra/tree/main/evals/public
  - task:
      type: text-generation
      name: Grade-school math (GSM8K, 5-shot)
    dataset:
      type: openai/gsm8k
      name: GSM8K
      config: main
    metrics:
    - type: exact_match
      name: Flexible extract
      value: 44.12
    - type: exact_match
      name: Strict match
      value: 43.9
    source:
      name: lm-evaluation-harness 0.4.13
      url: https://github.com/rahul05ranjan/hydra/tree/main/evals/public
  - task:
      type: text-generation
      name: Instruction following (IFEval)
    dataset:
      type: google/IFEval
      name: IFEval
    metrics:
    - type: accuracy
      name: Prompt-level strict
      value: 54.16
    - type: accuracy
      name: Instruction-level strict
      value: 63.91
    source:
      name: lm-evaluation-harness 0.4.13
      url: https://github.com/rahul05ranjan/hydra/tree/main/evals/public
---

# Hydra Nano

**A 0.75B-parameter local model that lets a coding agent hand off routine, read-only repository work.**

Hydra Nano is the model behind [Hydra](https://github.com/rahul05ranjan/hydra), a CLI that a frontier coding agent (Claude Code, Codex and others) calls instead of running noisy commands itself, such as test suites and builds. Hydra asks the model to choose from a fixed menu of read-only probes, runs those probes in code, and returns the command's own output lines. The model never writes a shell command.

One model serves all five Hydra heads:

| Head | Job | Typical question |
|---|---|---|
| `git` | Repository state, history, blame, branches | "which files changed in the last commit?" |
| `files` | Where a symbol is defined or used | "where is `parseConfig` defined?" |
| `read` | Return one function, range or outline of a file | "show `login` in src/auth.ts" |
| `test` | Digest a failing test or build log | `hydra run -- npm test` |
| `os` | Ports, processes, disk, memory, environment | "what is listening on port 5432?" |

| | |
|---|---|
| **Release** | v2, 2026-10-14; optional tool-calling adapter v5, 2026-12-09 |
| **Parameters** | 752,393,024 |
| **Base model** | [Qwen/Qwen3.5-0.8B](https://huggingface.co/Qwen/Qwen3.5-0.8B) |
| **Files** | `model.safetensors` (FP16, standard Transformers layout) and `hydra-nano-git-Q8_0.gguf` (llama.cpp); optional adapter in `toolcall-adapter-v5/` |
| **Context used by Hydra** | 8,192 tokens |
| **Language** | English |
| **License** | Apache 2.0 |

## Evaluation

All figures are end-to-end Hydra results: the task counts as solved only when the probe plan is right **and** the returned evidence contains every expected fact with nothing forbidden. Errors and timeouts count as failures. Every row was produced with the Q8_0 GGUF in this repository (SHA-256 `6d6542c8…410be`).

| Head | Development | Held-out | Notes |
|---|---|---|---|
| **Git** | 200/200 · extended 800/800 · paraphrase 800/800 | **963/1,000 (96.3%)** sealed `git1`; 96.17% usage-weighted | Sealed set never used for training or tuning; only its aggregate score was read. |
| **Files** | 192/200 (96.0%) | **980/1,000 (98.0%)** | Real CPython, Node.js, Go and Rust sources. |
| **Read** | 199/200 (99.5%) | **982/1,000 (98.2%)** | Most tasks are answered by deterministic slicing with no model call. Was 961/1,000 (96.1%) before fixes found on development data only. |
| **Test** | 200/200 · extended 572/572 · dev2 1,380/1,380 | **975/1,000 (97.5%)** holdout 2 | Small failure regions are returned whole; the model is called only for long ones (50 of 1,000). The first Test holdout (944/1,000) was scored while tuning, so a fresh one was built and frozen before scoring. Needs Hydra code from 2026-10-16 or later. |
| **OS** | 200/200 · extended 397/400 (99.25%) | **1,000/1,000 (100%)** | Probe outputs are synthetic Windows/macOS/Linux fixtures, not live host runs. |

### 10,000 fresh tasks (holdout 3)

A third held-out set, 2,000 per head, with new seeds, source files and wordings (Git and OS wordings written by a different model). It was built before scoring and run once on an NVIDIA T4 with the same Q8_0 GGUF; only aggregates were read.

| Head | Solved |
|---|---|
| **Git** | **1,944/2,000 (97.2%)** |
| **Files** | **1,962/2,000 (98.1%)** |
| **Read** | **1,951/2,000 (97.6%)** |
| **Test** | **1,950/2,000 (97.5%)** |
| **OS** | **1,980/2,000 (99.0%)** |
| **All** | **9,787/10,000 (97.9%)**, zero errors |

These are Hydra 0.3.6 scores. With 0.3.5 code, Git scored 94.2% and OS 98.0% on these wordings; both were fixed using separate development sets, without reading holdout 3's failures. Receipt: [`holdout3-summary.json`](https://github.com/rahul05ranjan/hydra/blob/main/evals/results/suite/holdout3/holdout3-summary.json).

- **Hardware.** All rows in the first table ran locally on an Apple Silicon laptop with llama.cpp b11563. The same GGUF scored 927/1,000 on the sealed set on an NVIDIA T4 with the earlier Hydra code.
- **Latency.** The median model call takes about 0.07 s for Files and OS on the Apple Silicon laptop.
- **Separation.** Development, held-out and training data come from separate generators, seeds and phrasings. Held-out failures were never inspected.
- **Receipts.** Every row has a JSON receipt in the [Hydra repository](https://github.com/rahul05ranjan/hydra/tree/main/evals/results/suite).

## In real use

Since 2026-10-17, Hydra has handled 807 calls in 39 coding sessions across 5 projects on the maintainer's machine. Of ~5,133,040 tokens of command output, ~134,914 reached the agent: 97% kept out of context.

| Work | Calls | Output read locally | Reached the agent | Kept out |
|---|---|---|---|---|
| Test and build runs | 791 | ~5,129,558 | ~131,722 | **97%** |
| File slices | 1 | ~508 | ~283 | 44% |
| System inspection | 1 | ~872 | ~687 | 21% |
| Git questions | 14 | ~2,102 | ~2,222 | -6% |

- **Test and build runs are where it pays.** Almost every real call was a test or build run.
- **Git questions did not pay in real use.** Hydra's answers were slightly longer than the git output they came from, so Hydra no longer steers agents to the git head. It still answers git questions when asked.
- Tokens are estimates (characters / 4) from Hydra's local ledger, which never leaves the machine. Updated 2026-12-09.

## Public benchmarks

The same tests run on Hydra Nano v2 and on its base model, Qwen3.5-0.8B, with identical settings, so the difference is what Hydra's fine-tuning changed. Both run with thinking off, as Hydra uses them.

| Benchmark | Hydra Nano v2 | Qwen3.5-0.8B (base) |
|---|---|---|
| **BFCL v4 non-live AST** (right function and arguments) | **73.77** | 48.62 |
| BFCL v4 live AST (user-contributed functions) | **65.51** | 55.66 |
| BFCL v4 multi-turn | 3.00 | 4.62 |
| BFCL v4 irrelevance detection, non-live (no call when no function fits) | 42.50 | **76.25** |
| BFCL v4 irrelevance detection, live | 27.49 | **75.90** |
| MMLU (0-shot, accuracy) | 49.23 | 48.38 |
| ARC-Challenge (0-shot, acc_norm) | 38.31 | 37.46 |
| HellaSwag (0-shot, acc_norm) | 49.89 | 49.64 |
| GSM8K (5-shot, flexible extract) | 44.12 | 43.37 |
| GSM8K (5-shot, strict match) | **43.90** | 32.07 |
| IFEval (prompt-level strict) | 54.16 | 53.79 |

- **Function calling improved.** Hydra Nano picks the right function and arguments far more often than its base model: +25 points on non-live and +10 on live BFCL.
- **It over-calls.** When no offered function fits, Hydra Nano still calls one, where the base model usually declines. Hydra's CLI never depends on this, because every head has a fixed menu and a code fallback, but check for it if you use the model with your own tools. The [optional adapter](#tool-calling-adapter-optional) fixes most of it.
- **No general ability was lost.** MMLU, ARC, HellaSwag, GSM8K and IFEval are all within a point of the base model or above it. The strict GSM8K gain comes from following the `#### answer` format more reliably, not from better arithmetic.
- **Multi-turn is weak for both.** Neither 0.8B model completes BFCL's multi-step tasks. Hydra makes one call per question.

How these were run:

- **BFCL** used bfcl-eval 2026.3.23, non-live, live and multi-turn categories. The agentic categories need third-party API keys and were not run, so BFCL's "Overall" score is not reported. Both models ran as Q8_0 GGUFs on llama.cpp b11563. bfcl-eval has no Qwen3.5 handler, so [one was added](https://github.com/rahul05ranjan/hydra/blob/main/evals/public/bfcl_qwen35.py). It prompts with the model's own chat template, types each XML tool-call argument by the function schema, and leaves scoring to bfcl-eval's unchanged checker.
- **MMLU, ARC-Challenge, HellaSwag, GSM8K and IFEval** used lm-evaluation-harness 0.4.13 and Transformers 5.19.0 on NVIDIA T4s in FP16. FP16 matched a BF16 run on the same 120 questions to within one question. The first three are scored by log-likelihood; GSM8K and IFEval use the chat template.
- **The base model** is `Qwen/Qwen3.5-0.8B` at revision `2fc06364`, loaded as the same 752,393,024-parameter text model. The vision tower is not used.
- **Receipts.** Settings and every score are in [`evals/results/public/summary.json`](https://github.com/rahul05ranjan/hydra/blob/main/evals/results/public/summary.json).

## Tool-calling adapter (optional)

[`toolcall-adapter-v5/`](https://huggingface.co/rahul05ranjan/hydra-nano-git/tree/main/toolcall-adapter-v5) holds a rank-16 LoRA for Hydra Nano v2 that fixes most of the over-calling above: with it, the model declines far more often when no offered function fits. **Hydra does not use it.** Hydra's heads pick from fixed menus and never need a decline, and the adapter costs some Git accuracy. Use it only if you call the model with your own tools.

BFCL v4, same server and settings, adapter at scale 1:

| BFCL v4 | Hydra Nano v2 | v2 + adapter |
|---|---|---|
| **Irrelevance detection, live** (no call when no function fits, 884) | 27.60 | **60.97** |
| **Irrelevance detection, non-live** (240) | 42.50 | **82.50** |
| Live AST (simple, multiple, parallel, parallel multiple; 1,351) | 65.6 | 66.1 |
| Live relevance detection (a call when one fits, 16) | 93.75 | 93.75 |
| Non-live multiple AST (200) | 81.0* | **88.0** |
| Non-live parallel AST (200) | **75.0*** | 59.5 |
| Non-live parallel multiple AST (200) | **78.0*** | 71.0 |

\* From the October run above. This run stopped before v2 reached these categories; the categories both runs finished agree to within one entry.

- **Declining more than doubles**, and live call accuracy and relevance stay where they were.
- **Parallel calls get worse.** Asking for several calls in one reply loses 15.5 points on non-live parallel and 7 on parallel multiple.
- **Git gets slightly worse.** On Hydra's Git development sets, v2 plus the adapter scores 197/200, 779/800 and 799/800, against v2's 200, 800 and 800 with the same runner.
- **Not measured:** multi-turn and non-live simple calls. The run stopped before reaching them.

Run it with llama.cpp:

```bash
llama-server -m hydra-nano-git-Q8_0.gguf --lora-scaled toolcall-adapter-v5/hydra-nano-git-toolcall-v5-F16.gguf:1 \
  --host 127.0.0.1 --port 8080 -c 8192
```

Run Hydra on a separate server without the adapter. llama.cpp's prompt cache can carry the adapter into later requests on the same server even when a request turns it off (seen on b11563: 6 of 15 replies changed), so one server should not serve both.

With Transformers, `adapter_model.safetensors` is a PEFT adapter for this repository at revision `8129125f`: `PeftModel.from_pretrained(model, "rahul05ranjan/hydra-nano-git", subfolder="toolcall-adapter-v5")`.

How it was made: LoRA rank 16, alpha 16, on the attention, MLP and linear-attention projections, 400 steps on Kaggle, starting from v2. The targets are written by GLM-5.3 (MIT-style licence) for questions from [glaive-function-calling-v2](https://huggingface.co/datasets/glaiveai/glaive-function-calling-v2) (Apache-2.0), [hermes-function-calling-v1](https://huggingface.co/datasets/NousResearch/hermes-function-calling-v1) (Apache-2.0) and [xlam-irrelevance-7.5k](https://huggingface.co/datasets/MadeAgents/xlam-irrelevance-7.5k) (CC-BY-4.0), and checked against those datasets' labels, alongside v2's own Git and chat replies. The adapter was recovered from the merged checkpoint: 99.99% of the change lies in rank 16. Scores are in [`toolcall-adapter-v5/bfcl-results.json`](https://huggingface.co/rahul05ranjan/hydra-nano-git/blob/main/toolcall-adapter-v5/bfcl-results.json). GGUF SHA-256 `0411381239a5f8f0d619526e151153c4eae283ce69e6e27a8237dea86c134074`.

## Quick start

### With Hydra (recommended)

One command installs a pinned llama.cpp runtime, downloads this GGUF, verifies its SHA-256, and sets up Hydra for each coding tool it finds (Claude Code, Codex, Cursor, Gemini CLI and others):

```bash
npx hydra-nano@latest
```

For the `hydra` command in your own terminal:

```bash
npm install -g hydra-nano
hydra doctor
hydra run -- npm test
hydra ask --head git "which branch am I on and what is modified?"
```

### With llama.cpp

```bash
llama-server -m hydra-nano-git-Q8_0.gguf --alias hydra-nano:git --host 127.0.0.1 --port 8080 -c 8192
```

Hydra sends each request with a JSON schema (`response_format`), so llama.cpp constrains decoding to valid JSON. Do the same if you call the model yourself. Unconstrained output can be malformed JSON.

### With Transformers

```python
import torch
from transformers import AutoModelForCausalLM, AutoTokenizer

model_id = "rahul05ranjan/hydra-nano-git"
tokenizer = AutoTokenizer.from_pretrained(model_id)
model = AutoModelForCausalLM.from_pretrained(model_id, dtype=torch.float32)  # FP16 on CPU can overflow

messages = [
    {"role": "system", "content": 'Choose read-only git probes. Reply with JSON {"probes":[{"probe":...}]}. '
                                  'Probes: status, log, diff, show, blame, branches, stash, worktrees.'},
    {"role": "user", "content": "which branch am I on?"},
]
inputs = tokenizer.apply_chat_template(messages, add_generation_prompt=True, enable_thinking=False,
                                       return_tensors="pt", return_dict=True)
output = model.generate(**inputs, max_new_tokens=64, do_sample=False)
print(tokenizer.decode(output[0, inputs["input_ids"].shape[-1]:], skip_special_tokens=True))
```

On a GPU, use `dtype=torch.bfloat16` and `device_map="auto"`. The production prompts and probe menus are in [`skills/hydra/scripts/lib`](https://github.com/rahul05ranjan/hydra/tree/main/skills/hydra/scripts/lib). The model is trained on those prompts, so a different prompt gives weaker results.

## How it stays safe

- **No generated commands.** The model returns a JSON choice from a fixed menu, and code builds and runs the command.
- **Read-only menus.** No head can commit, push, reset, delete or write files.
- **Checked arguments.** A path, revision, author or search term from the model is used only if it appears in the question and the tool confirms it exists.
- **Verbatim evidence.** Results are the command's own lines. The model only chooses which lines to show, and whole lists or explicitly requested slices are returned in full.
- **Secret guardrail.** The OS head refuses environment variables whose names look like keys, tokens, passwords or credentials.

These guarantees come from the Hydra CLI. If you run the model on its own, it is just a text generator.

## Training

1. **Supervised fine-tuning with LoRA.** Qwen3.5-0.8B was tuned on synthetic Git planning prompts in MLX and the adapter was fused into the weights.
2. **Full-parameter fine-tuning, stage 1.** All 752M parameters were trained on 1,040 newly written synthetic examples covering all ten Git probes and four evidence families: 67 optimizer updates at learning rate 2e-6.
3. **Full-parameter fine-tuning, stage 2.** Training continued on 1,560 more varied examples covering phrasing, filenames, authors, references and scope combinations: 62 updates at learning rate 1e-6. The total is 129 updates.

Both full-parameter stages ran on one NVIDIA T4. They used FP32 master weights, an AdamW optimizer whose state lives on the CPU, FP16 activations with gradient checkpointing, and loss on assistant tokens only.

No evaluation inputs were used for training: no sealed `git1` worlds, phrasings or word lists, and no development or held-out tasks. The checkpoint's SHA-256 is `7b6b4662dbba3542fd296696b1c94e06240b28931e5b8ac6eec5cb99fc3dc8f0`.

The GGUF was converted with llama.cpp `convert_hf_to_gguf.py` at commit `a05e58c` (`--outtype q8_0`). Converting this checkpoint again reproduces the same file byte for byte.

## Limitations

- **Calls a tool when none fits.** On BFCL irrelevance detection it scores 42.5% (non-live) and 27.5% (live), against 76% for the base model. See [Public benchmarks](#public-benchmarks). The [optional adapter](#tool-calling-adapter-optional) raises these to 82.5% and 61.0% but weakens parallel calls.
- **Test head.** Its held-out failures (25 of 1,000) are not inspected, so their causes are unknown. Read the raw log when a digest looks incomplete.
- **OS evaluation is synthetic.** It tests planning and evidence on fixture outputs with the real secret guardrail. On macOS and Windows the memory probe does not yet report swap.
- **Savings depend on the work.** In real use, test and build runs kept 97% of their output out of the agent's context, but git questions saved nothing (see [In real use](#in-real-use)). In a controlled trial of 36 Claude Code sessions extracting functions from real source code, forcing that work through Hydra used 72% more tokens than the agent's own tools, so Hydra leaves source reading and search to the agent.
- **Scope.** The model was trained for Git planning and evidence only. Its behavior on the other heads comes from Hydra's prompts and code. It is not a general assistant, and English is the only language tested.

## Intended use

**Use it for:** local, read-only inspection that a coding agent delegates through Hydra, on developer machines and CI runners.

**Do not use it for:** any operation that writes, deletes or changes state; security decisions; or answering questions without the Hydra evidence path.

## Citation

```bibtex
@software{hydra_nano_2026,
  title  = {Hydra Nano: a local read-only coprocessor model for coding agents},
  author = {rahul05ranjan},
  year   = {2026},
  url    = {https://huggingface.co/rahul05ranjan/hydra-nano-git}
}
```
