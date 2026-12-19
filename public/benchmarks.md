# VERIDICT | Context War benchmark report

Static record of synthetic evaluation runs. Opening this file runs no analysis.
There is no official hidden-set score or live 50-case accuracy measurement.

## Deterministic tests

| Sample | Correct decisions | Mean evidence /60 | Mean total /100 | Invalid |
|---|---:|---:|---:|---:|
| Annotated regression before fixes | 22/30 | 52.40 | 81.73 | 1/30 |
| Same regression after fixes | 30/30 | 60 | 100 | 0/30 |
| Separate reference cases | 50/50 | 60 | 100 | 0/50 |
| Legacy parser after fixes | 104/104 | 60 | 100 | 0/104 |

The first three rows supply reference semantics directly to the reasoning engine.
In the separate set, removing any single citation broke the proof in all 118
checks with authority fixed. The legacy parser handles a limited grammar.
These results do not measure AI comprehension of unseen text.

## Historical live OpenRouter requests

| Run | Correct decisions | Mean evidence /60 | Mean total /100 | Invalid | Mean ms |
|---|---:|---:|---:|---:|---:|
| Earlier smoke run | 3/3 | 60 | 100 | 0/3 | 7,018 |
| Later production preflight | 2/3 | 40 | 66.67 | 1/3 | 7,521 |

Both runs predate this release. The later preflight used two detailed requests
and one judging request. The conflicting-policy packet returned HTTP 502.
One correct verdict still missed an expiry in extraction. The samples are
too small to predict reliability. No live model was invoked for this release audit.

A correct decision earns 40 points. Evidence earns the best 120 × shared IDs /
(submitted count + accepted count) across accepted proofs. Invalid or absent
answers earn zero overall and remain in the denominator.

[Methods and saved observations](https://github.com/Ak759-wq/Ak759-wq-veridict/blob/main/EVALUATION.md)
