"""Copy packed sheets into the playground. With --standins, characters not rendered yet borrow the footman so the page can be tested."""
import json, pathlib, shutil, sys
src, dst = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
ALL = "mull marda footman spearman fen knight skeleton zombie drowned noble saint zombie2 root wolf".split()
cast = json.loads((src / "cast.json").read_text())
out, missing = {}, []
for n in ALL:
    real = n if n in cast and (src / f"{n}.webp").exists() else None
    if not real:
        missing.append(n)
        if "--standins" not in sys.argv: continue
        real = "footman"
    shutil.copy(src / f"{real}.webp", dst / f"{n}.webp"); out[n] = cast[real]
for p in src.glob("*_*.webp"): shutil.copy(p, dst / p.name)
(dst / "cast.json").write_text(json.dumps(out, separators=(",", ":")))
print("missing:", missing or "none", "| total KB", sum(p.stat().st_size for p in dst.iterdir()) // 1024)
