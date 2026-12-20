"""Measures the strip reader and compares it with the first version of the app.

    python tests/benchmark.py            (about 3 minutes)

A. Real photos, changed on purpose: turned, tilted, blurred, darker, coloured light, new background.
   Counted as found when all ten centres are inside the right pads (36% of one step).
B. Drawn strips with known levels, photographed "virtually" in the same way. Counted per pad.
C. Pictures without a strip (tests/no_strip, or a folder given as the first argument).

This measures the software. It does not compare the results with a laboratory.
"""
import glob
import json
import os
import sys
from concurrent.futures import ProcessPoolExecutor

import cv2
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import chart                                    # noqa: E402
import strip_reader as reader                   # noqa: E402

OLD = os.environ.get("URONEXA_OLD_APP")         # path to the first app.py, only for the comparison
SAMPLES = os.path.join(os.path.dirname(HERE), "samples")


def shoot(img, pts, rng, level):
    """A new 'photo' of the picture. level 0 = easy, 1 = normal, 2 = hard."""
    h, w = img.shape[:2]
    turn = rng.uniform(-1, 1) * (2, 25, 180)[level]
    S = int(h * rng.uniform(1.12, 1.4))
    base = rng.uniform(95, 225) + rng.uniform(-14, 14, 3)
    canvas = np.clip(cv2.resize(rng.normal(0, 7, (9, 9, 3)), (S, S), interpolation=cv2.INTER_CUBIC) + base
                     + rng.normal(0, 3, (S, S, 1)), 0, 255).astype(np.float32)
    c = np.float32([[0, 0], [w, 0], [w, h], [0, h]]) - [w / 2, h / 2]
    a = np.radians(turn)
    q = c @ np.array([[np.cos(a), np.sin(a)], [-np.sin(a), np.cos(a)]]) * rng.uniform(0.82, 1.0) + S / 2
    q = q + rng.uniform(-1, 1, (4, 2)) * S * (0.0, 0.008, 0.016)[level]
    M = cv2.getPerspectiveTransform(np.float32(c + [w / 2, h / 2]), np.float32(q))
    mask = cv2.warpPerspective(np.ones((h, w), np.float32), M, (S, S))[..., None]
    out = cv2.warpPerspective(img, M, (S, S), flags=cv2.INTER_AREA).astype(np.float32) * mask + canvas * (1 - mask)
    tint = 1 + rng.uniform(-1, 1, 3) * (0.02, 0.08, 0.15)[level]
    yy, xx = np.mgrid[0:S, 0:S] / S - 0.5
    shade = 1 + (xx * rng.uniform(-1, 1) + yy * rng.uniform(-1, 1)) * (0.05, 0.2, 0.35)[level]
    out = out * tint * shade[..., None] * rng.uniform(*((0.95, 1.05), (0.75, 1.1), (0.6, 1.12))[level])
    out = cv2.GaussianBlur(out, (0, 0), 0.3 + rng.uniform(0, (0.4, 1.4, 2.4)[level]))
    out = np.clip(out + rng.normal(0, (1, 3, 6)[level], out.shape), 0, 255).astype(np.uint8)
    out = cv2.imdecode(cv2.imencode(".jpg", out, [1, int(rng.uniform(60, 95))])[1], 1)
    return out, cv2.perspectiveTransform(np.float32(pts)[None], M)[0]


def draw_strip(levels, rng, layout):
    """Clean picture of a strip where every level is known."""
    H, W, pad, gap = 1100, 260, 50, 19
    img = np.full((H, W, 3), rng.uniform(150, 225), np.float32) + rng.uniform(-6, 6, 3)
    x = W // 2
    cv2.rectangle(img, (x - 27, 18), (x + 27, H - 25), (244, 245, 245), -1)
    pts = []
    for i, (n, lv) in enumerate(zip(layout["pads"], levels)):
        y = 34 + i * (pad + gap)
        rgb = np.array(layout["chart"][n][lv][0], float) + rng.normal(0, 4, 3)
        cv2.rectangle(img, (x - 25, y + 3), (x + 27, y + pad + 4), (205, 208, 210), -1)
        cv2.rectangle(img, (x - 25, y), (x + 25, y + pad), tuple(rgb[::-1]), -1)
        pts.append((x, y + pad / 2))
    img += cv2.resize(rng.normal(0, 4, (H // 4, W // 4, 1)), (W, H))[..., None]
    return np.clip(img, 0, 255).astype(np.uint8), pts


def old_centres(img):
    """Pad centres and results of the first version, read from its debug picture."""
    import importlib.util
    import tempfile
    tmp = tempfile.mkdtemp()
    os.chdir(tmp)
    spec = importlib.util.spec_from_file_location("old_app", OLD)
    old = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(old)
    cv2.imwrite("a.png", img)
    boxes, draw = [], cv2.rectangle

    def spy(im, a, b, col, th=1):
        if th == -1 and col == (0, 255, 0):
            boxes.append(((a[0] + b[0]) / 2, (a[1] + b[1]) / 2))
        return draw(im, a, b, col, th)
    old.cv2.rectangle = spy
    try:
        res, _ = old.extract_colors("a.png")
        return np.array(boxes), res["biomarkers"]
    except Exception:
        return None, None
    finally:
        cv2.rectangle = draw


def job(args):
    kind, seed, level, src = args
    cv2.setNumThreads(1)
    rng = np.random.default_rng(seed)
    out = dict(kind=kind, level=level, src=src, new=None, old=None)
    levels = None
    if kind == "none":
        try:
            img = reader.load_image(src)
        except Exception:
            return None
        pts = None
    elif kind == "real":
        img = reader.load_image(src)
        first = reader.read_strip(img)
        pts = [np.mean(p["box"], axis=0) for p in first["pads"]]
        levels = [p["level"] for p in first["pads"]]
        if level >= 0:
            img, pts = shoot(img, pts, rng, level)
    else:
        layout = chart.LAYOUTS["uro_first" if kind == "drawn H10" else "leu_first"]
        levels = [int(rng.integers(len(layout["chart"][n]))) if rng.random() < .6 else 0 for n in layout["pads"]]
        img, pts = draw_strip(levels, rng, layout)
        img, pts = shoot(img, pts, rng, level)
    k = min(1, 1100 / max(img.shape[:2]))
    small = cv2.resize(img, None, fx=k, fy=k, interpolation=cv2.INTER_AREA) if k < 1 else img
    try:
        r = reader.read_strip(small)
        got = [p["level"] for p in r["pads"]]
        out["new"] = True
        if pts is not None:
            c = np.array([np.mean(p["box"], axis=0) for p in r["pads"]]) / k
            pitch = np.hypot(*(np.subtract(pts[9], pts[0]))) / 9
            out["found"] = bool((np.hypot(*(c - pts).T) < pitch * 0.36).all())
            out["same"] = [int(a == b) for a, b in zip(got, levels)]
            out["near"] = [int(abs(a - b) <= 1) for a, b in zip(got, levels)]
            out["clear"] = [int(p["match"] == "clear") for p in r["pads"]]
    except reader.StripError:
        out["new"] = False
    if OLD:
        c, _ = old_centres(img)
        out["old"] = c is not None
        if c is not None and pts is not None and len(c) == 10:
            pitch = np.hypot(*(np.subtract(pts[9], pts[0]))) / 9
            out["old_found"] = bool((np.hypot(*(c - pts).T) < pitch * 0.36).all())
    return out


def main(no_strip, n_real=15, n_drawn=50):
    jobs = []
    for i, f in enumerate(sorted(glob.glob(os.path.join(SAMPLES, "*.jp*g")))):
        jobs.append(("real", 0, -1, f))
        jobs += [("real", 1000 * i + 100 * lv + s, lv, f) for lv in range(3) for s in range(n_real)]
    jobs += [(kind, 50000 + 1000 * lv + s, lv, None) for kind in ("drawn H10", "drawn Multistix")
             for lv in range(3) for s in range(n_drawn)]
    jobs += [("none", 0, 0, f) for f in sorted(glob.glob(os.path.join(no_strip, "*")))]
    with ProcessPoolExecutor(min(8, os.cpu_count() or 2)) as pool:
        rows = [r for r in pool.map(job, jobs, chunksize=4) if r]
    pct = lambda v: round(100 * float(np.mean(v)), 1) if len(v) else None     # noqa: E731
    result = {}
    for kind in ("real", "drawn H10", "drawn Multistix"):
        for lv, name in ((-1, "original"), (0, "easy"), (1, "normal"), (2, "hard")):
            part = [r for r in rows if r["kind"] == kind and r["level"] == lv]
            if not part:
                continue
            read = [r for r in part if r["new"]]
            hits = [r for r in read if r.get("found")]
            same = [v for r in read for v in r["same"]]
            sure = [v for r in read for v, c in zip(r["same"], r["clear"]) if c]
            result[f"{kind}, {name}"] = {
                "photos": len(part), "found_all_10_pads": pct([bool(r.get("found")) for r in part]),
                "refused": pct([not r["new"] for r in part]),
                "read_in_the_wrong_place": pct([bool(r["new"] and not r.get("found")) for r in part]),
                "pad_result_right": pct(same), "pad_result_within_one_step": pct([v for r in read for v in r["near"]]),
                "right_when_marked_clear": pct(sure), "share_marked_clear": pct([c for r in read for c in r["clear"]]),
                "first_version_found_all_10_pads": pct([bool(r.get("old_found")) for r in part]) if OLD else None}
    none = [r for r in rows if r["kind"] == "none"]
    if none:
        result["pictures without a strip"] = {"photos": len(none), "refused": pct([not r["new"] for r in none]),
                                              "first_version_refused": pct([not r["old"] for r in none]) if OLD else None}
    if "-v" in sys.argv:
        for f in sorted({r["src"] for r in rows if r["kind"] == "real"}):
            print(os.path.basename(f), [pct([bool(r.get("found")) for r in rows if r["src"] == f and r["level"] == lv]) for lv in range(3)],
                  [pct([not r["new"] for r in rows if r["src"] == f and r["level"] == lv]) for lv in range(3)])
        print([os.path.basename(r["src"]) for r in rows if r["kind"] == "none" and r["new"]])
    print(json.dumps(result, indent=1))
    with open(os.path.join(HERE, "benchmark_results.json"), "w", encoding="utf8") as f:
        json.dump(result, f, indent=1)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "no_strip"))
