"""Recover a LoRA adapter from a merged tool-calling checkpoint, so it can be served on top of unchanged v2.

Every LoRA run since v4 (train/kaggle/toolcall_train.py) merged its rank-16 adapters into v2's weights before
saving, and every merged candidate lost some Git accuracy. llama-server can instead load an adapter beside the base
model and apply it per request (the request's `lora` field; with --lora-init-without-apply a request without the
field runs the base alone), so the Hydra heads can keep v2 exactly while tool calling gets the adapter.

The merged weight is base + B @ A (scale alpha / rank = 1), so merged - base has rank at most 16 apart from the
rounding of the merge. This script takes that difference for each target module, keeps its top 16 singular values
as B and A, checks that no other tensor changed, and reports how much of the difference the rank-16 part holds.
Output is a PEFT-style folder (adapter_config.json, adapter_model.safetensors) that llama.cpp's
convert_lora_to_gguf.py reads.

Usage: python train/extract_lora.py --base <v2 hf dir> --merged <candidate hf dir> --out <adapter dir> [--rank 16]
"""
import argparse
import json
from pathlib import Path

import torch
from safetensors import safe_open
from safetensors.torch import save_file

TARGETS = ('q_proj', 'k_proj', 'v_proj', 'o_proj', 'gate_proj', 'up_proj', 'down_proj', 'in_proj_qkv', 'in_proj_z',
           'out_proj')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--base', required=True)
    parser.add_argument('--merged', required=True)
    parser.add_argument('--out', required=True)
    parser.add_argument('--rank', type=int, default=16)
    args = parser.parse_args()
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    tensors, report = {}, {'modules': 0, 'unchangedTargets': [], 'changedOthers': [], 'worstResidual': 0.0}
    captured = total = 0.0
    with safe_open(Path(args.base) / 'model.safetensors', 'pt') as base, \
            safe_open(Path(args.merged) / 'model.safetensors', 'pt') as merged:
        if set(base.keys()) != set(merged.keys()):
            raise ValueError('Base and merged checkpoints hold different tensors')
        for name in sorted(base.keys()):
            delta = merged.get_tensor(name).float() - base.get_tensor(name).float()
            module = name.removesuffix('.weight').rsplit('.', 1)[-1]
            if not (name.endswith('.weight') and module in TARGETS and delta.dim() == 2):
                if delta.abs().max() > 0:
                    report['changedOthers'].append(name)
                continue
            if delta.abs().max() == 0:
                report['unchangedTargets'].append(name)
                continue
            u, s, vh = torch.linalg.svd(delta, full_matrices=False)
            root = s[:args.rank].sqrt()
            b, a = u[:, :args.rank] * root, root[:, None] * vh[:args.rank]
            residual = (torch.linalg.norm(delta - b @ a) / torch.linalg.norm(delta)).item()
            report['worstResidual'] = max(report['worstResidual'], residual)
            captured += float((s[:args.rank] ** 2).sum())
            total += float((s ** 2).sum())
            prefix = 'base_model.model.' + name.removesuffix('.weight')
            tensors[prefix + '.lora_A.weight'] = a.to(torch.float32).contiguous()
            tensors[prefix + '.lora_B.weight'] = b.to(torch.float32).contiguous()
            report['modules'] += 1
    if report['changedOthers']:
        raise ValueError(f"Tensors outside the LoRA targets changed: {report['changedOthers'][:5]}")
    report['energyInRank'] = captured / total
    save_file(tensors, out / 'adapter_model.safetensors')
    config = {'peft_type': 'LORA', 'task_type': 'CAUSAL_LM', 'r': args.rank, 'lora_alpha': args.rank,
              'target_modules': list(TARGETS), 'lora_dropout': 0.0, 'bias': 'none',
              'base_model_name_or_path': str(Path(args.base).resolve())}
    (out / 'adapter_config.json').write_text(json.dumps(config, indent=2) + '\n')
    (out / 'extraction.json').write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps({k: v for k, v in report.items() if k != 'unchangedTargets'} | {'unchangedTargets': len(report['unchangedTargets'])}))


if __name__ == '__main__':
    main()
