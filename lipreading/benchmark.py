"""Run a visual-only decoder against consented, locally stored labeled clips."""
import argparse
import json
import re
import subprocess
import tempfile
from pathlib import Path


def words(s):
    return re.findall(r"[a-z0-9]+(?:'[a-z0-9]+)?", s.lower())


def edit_distance(a, b):
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        nxt = [i]
        for j, y in enumerate(b, 1):
            nxt.append(min(row[j] + 1, nxt[-1] + 1, row[j-1] + (x != y)))
        row = nxt
    return row[-1]


def metrics(rows):
    total = sum(len(words(r["reference"])) for r in rows)
    accepted = [r for r in rows if r["prediction"] is not None]
    accepted_words = sum(len(words(r["reference"])) for r in accepted)
    errors = sum(edit_distance(words(r["reference"]), words(r["prediction"])) for r in accepted)
    return {"clips": len(rows), "accepted": len(accepted),
            "coverage": len(accepted) / len(rows) if rows else None,
            "accepted_wer": errors / accepted_words if accepted_words else None,
            "overall_wer_abstention_as_deletion": (errors + total - accepted_words) / total if total else None}


def silent_clip(src, dst):
    subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", str(src),
                    "-map", "0:v:0", "-an", "-sn", "-dn", "-map_metadata", "-1",
                    "-map_chapters", "-1", "-vf", "fps=25", "-c:v", "libx264",
                    "-pix_fmt", "yuv420p", str(dst)], check=True, timeout=120)


def run_decoder(command, clip):
    p = subprocess.run([*command, str(clip)], capture_output=True, text=True,
                       check=True, timeout=300)
    result = json.loads(p.stdout)
    if not isinstance(result, dict) or "prediction" not in result:
        raise ValueError("Decoder must return a JSON object with prediction")
    prediction = result["prediction"]
    if prediction is not None and (not isinstance(prediction, str) or not words(prediction)):
        raise ValueError("prediction must be nonempty text or null")
    return prediction


def evaluate(manifest, decoder):
    rows = []
    with tempfile.TemporaryDirectory(prefix="vsr-") as d:
        tmp = Path(d)
        for i, line in enumerate(manifest.read_text().splitlines()):
            if not line.strip():
                continue
            sample = json.loads(line)
            ref = sample["reference"]
            if not isinstance(ref, str) or not words(ref):
                raise ValueError(f"Empty or invalid reference at row {i + 1}")
            source = (manifest.parent / sample["video"]).resolve()
            clip = tmp / f"clip-{i:06d}.mp4"
            try:
                silent_clip(source, clip)
                prediction = run_decoder(decoder, clip)
                error = None
            except (subprocess.SubprocessError, OSError, ValueError) as exc:
                prediction = None
                error = type(exc).__name__
            finally:
                clip.unlink(missing_ok=True)
            rows.append({"row": i + 1, "reference": ref, "prediction": prediction, "error": error})
    return {"metrics": metrics(rows), "rows": rows}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("manifest", type=Path)
    p.add_argument("--decoder", nargs="+", required=True, help="Local command; receives silent video path as last arg")
    args = p.parse_args()
    print(json.dumps(evaluate(args.manifest, args.decoder), indent=2))


if __name__ == "__main__":
    main()
