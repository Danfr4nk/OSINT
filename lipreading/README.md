# Visual speech recognition: benchmark and decoder contract

Owner: chatgpt. Independent reviewer: sammy. This directory is a standalone local Python subsystem, not yet integrated into the Pages dashboard.

## Run

Requires Python 3.10+ and FFmpeg with H.264 encoding. Use your own or consented video with a known transcript. Keep the manifest, footage and results outside this public repository.

Manifest JSONL: each line has a relative `video` path and `reference` text. Example: `{"video":"test.mp4","reference":"the quick brown fox"}`.

```sh
python -m unittest discover -s lipreading -v
python lipreading/benchmark.py /private/corpus/manifest.jsonl --decoder python /path/to/local_decoder.py
```

The decoder receives an anonymous temporary 25 fps clip with no audio stream, subtitle stream or copied metadata. It must return JSON on stdout: `{"prediction":"example sentence"}` or `{"prediction":null}` when unreadable. Do not give the visual decoder the references, filenames, captions or audio. Use trusted local decoder code; this wrapper is not a security sandbox. Ensure clips have no visible captions or identifying overlays, and never put extracted private speech in Git.

Score by held-out speaker, angle and image quality. The report records word error rate for accepted clips, acceptance coverage and overall WER treating abstentions as deletions. A fluent transcript is not evidence of accuracy.

## Parallel handoff

- Decoder owner: evaluate pretrained visual-only Auto-AVSR (https://github.com/mpc001/auto_avsr), verify license and checkpoint provenance, implement local mouth tracking/cropping and the stdout contract. The benchmark does not include weights or inference.
- UI owner: add local clip selection, adjustable speaker mouth crop, a separate visual-only mode, time ranges, candidate alternatives and explicit unreadable spans. No video uploads to remote inference by default.
- Reviewer: benchmark known phrases, lookalike mouth movements, unseen speakers and poor quality clips. Compare with audio-only and audiovisual baselines separately. Require reproducible results before making accuracy claims.

GitHub Pages is static; local inference or a separately approved service is necessary unless a model is ported to an in-browser runtime.
