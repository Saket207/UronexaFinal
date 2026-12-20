"""Finds a 10-pad urine test strip in a photo and reads the colour of every pad.

Steps
1. find_pads:  look for small square blobs, then find ten equal steps on one line
               (any position, any tilt).
2. straighten: turn and crop the photo so that the strip stands upright.
3. refine:     lock the ten-pad grid to the real pad edges.
4. colours:    white balance on the plastic between the pads, then the median of
               the middle of each pad (glare is left out).
"""
import cv2
import numpy as np

PADS = 10
UNIT = 40            # one pad step in the upright picture, in pixels
TOP, BOTTOM = 3, 8   # spare steps above the first pad and below the last pad


class StripError(Exception):
    """The photo can't be read. The text is shown to the user."""


def load_image(path):
    with open(path, "rb") as f:
        return decode_image(f.read())


def decode_image(raw):
    data = np.frombuffer(raw, np.uint8)
    img = cv2.imdecode(data, cv2.IMREAD_COLOR) if len(data) else None   # also applies the phone's rotation tag
    if img is None:
        raise StripError("This file is not a picture we can open. Please use a JPG or PNG photo.")
    h, w = img.shape[:2]
    if min(h, w) < 60 or max(h, w) < 300:
        raise StripError("The picture is too small. Please take a closer, sharper photo.")
    scale = 1100 / max(h, w)
    if scale < 1:
        img = cv2.resize(img, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
    return img


def _blobs(img):
    """Square-looking blobs from many thresholds. Returns rows of x, y, size, angle."""
    h, w = img.shape[:2]
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB)
    lab = cv2.bilateralFilter(lab, 7, 22, 5)
    found = []
    lo, hi = (max(h, w) * 0.012) ** 2, (max(h, w) * 0.13) ** 2

    def take(mask):
        contours, _ = cv2.findContours(mask, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
        for c in contours:
            if len(c) < 4:
                continue
            (x, y), (a, b), angle = cv2.minAreaRect(c)
            area = a * b
            if not lo < area < hi or min(a, b) / max(a, b) < 0.66:
                continue
            if cv2.contourArea(c) / area < 0.74:
                continue
            found.append((x, y, np.sqrt(area), angle % 90))

    kernel = np.ones((3, 3), np.uint8)
    for ch in range(3):
        plane = lab[:, :, ch]
        a, b = np.percentile(plane, (1, 99))
        for t in np.linspace(a, b, 18)[1:-1]:
            m = (plane > t).astype(np.uint8) * 255
            take(m)
            take(cv2.morphologyEx(m, cv2.MORPH_OPEN, kernel, iterations=2))
            take(cv2.morphologyEx(255 - m, cv2.MORPH_OPEN, kernel, iterations=2))
    for block in (31, 61, 121):
        for ch in (1, 2, 0):
            for c in (-2, 2):
                take(cv2.adaptiveThreshold(lab[:, :, ch], 255, cv2.ADAPTIVE_THRESH_MEAN_C,
                                           cv2.THRESH_BINARY, block, c))
    if not found:
        return np.zeros((0, 5))
    # merge blobs that describe the same square
    pts, out = np.array(found), []
    used = np.zeros(len(pts), bool)
    for i in range(len(pts)):
        if used[i]:
            continue
        near = (np.hypot(pts[:, 0] - pts[i, 0], pts[:, 1] - pts[i, 1]) < pts[i, 2] * 0.22) & \
               (np.abs(pts[:, 2] / pts[i, 2] - 1) < 0.25) & ~used
        used |= near
        out.append((*np.median(pts[near], axis=0), near.sum()))
    out = np.array(out)
    return out[np.argsort(-out[:, 4])][:260]


def _lines(blobs):
    """Best lines of equally spaced squares: list of (score, origin, step vector, first, last)."""
    best = []
    n = len(blobs)
    if n < 4:
        return best
    xy, size = blobs[:, :2], blobs[:, 2]
    weight = np.minimum(blobs[:, 4], 6) / 6
    for i in range(n):
        d = xy - xy[i]
        dist = np.hypot(d[:, 0], d[:, 1])
        ratio = dist / size[i]
        ok = np.where((ratio > 1.05) & (ratio < 2.1) & (np.abs(size / size[i] - 1) < 0.32))[0]
        for j in ok:
            step = d[j]
            L = dist[j]
            u = step / L
            along = d @ u / L
            across = np.abs(d @ np.array([-u[1], u[0]])) / L
            k = np.rint(along)
            hit = (np.abs(along - k) < 0.17) & (across < 0.16) & (np.abs(k) < PADS) & \
                  (np.abs(size / size[i] - 1) < 0.32)
            ks = np.unique(k[hit])
            if len(ks) < 4:
                continue
            # best window of ten
            for s in range(int(ks.min()), int(max(ks.min(), ks.max() - PADS + 1)) + 1):
                inside = hit & (k >= s) & (k < s + PADS)
                kk = k[inside]
                uniq = np.unique(kk)
                if len(uniq) < 4:
                    continue
                score = sum(weight[inside][kk == q].max() for q in uniq) + 0.6 * len(uniq)
                score -= 2.5 * np.mean(np.abs(along[inside] - kk) + across[inside])
                best.append((score, i, j, s, len(uniq)))
    best.sort(key=lambda r: -r[0])
    out = []
    for score, i, j, s, count in best[:400]:
        d = xy - xy[i]
        step = d[j]
        L = np.hypot(*step)
        u = step / L
        along = d @ u / L
        across = np.abs(d @ np.array([-u[1], u[0]])) / L
        k = np.rint(along)
        hit = (np.abs(along - k) < 0.17) & (across < 0.16) & (k >= s) & (k < s + PADS) & \
              (np.abs(size / size[i] - 1) < 0.32)
        A = np.stack([np.ones(hit.sum()), k[hit]], 1)          # least squares line
        fit, *_ = np.linalg.lstsq(A, xy[hit], rcond=None)
        origin, vec = fit
        if any(abs(np.hypot(*(origin - o[1]))) < np.hypot(*vec) * 1.2 and
               abs(vec @ o[2]) > 0.98 * np.hypot(*vec) * np.hypot(*o[2]) for o in out):
            continue
        out.append((score, origin, vec, s, s + PADS - 1, float(np.median(size[hit]))))
        if len(out) >= 5:
            break
    return out


def _upright(img, origin, vec):
    """Warps so that grid step k of the line sits at y = (TOP + k) * UNIT, x = centre."""
    H, W = (TOP + PADS + BOTTOM + TOP) * UNIT, 5 * UNIT
    side = np.array([vec[1], -vec[0]])
    src = np.float32([origin, origin + vec * 10, origin + side * 2])
    cx = W / 2
    dst = np.float32([[cx, TOP * UNIT], [cx, (TOP + 10) * UNIT], [cx + 2 * UNIT, TOP * UNIT]])
    M = cv2.getAffineTransform(src, dst)
    inside = cv2.warpAffine(np.full(img.shape[:2], 255, np.uint8), M, (W, H))
    return cv2.warpAffine(img, M, (W, H), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE), M, inside


_STEP, _START = [g.ravel() for g in np.meshgrid(np.linspace(UNIT * 0.94, UNIT * 1.06, 13),
                                                np.linspace((TOP - 0.45) * UNIT, (TOP + 0.45) * UNIT, 25))]
_CENTRES = _START[:, None] + np.arange(PADS) * _STEP[:, None]


def _refine(up, size):
    """Moves and stretches the grid until pad centres are flat and gaps have edges."""
    lab = cv2.cvtColor(cv2.GaussianBlur(up, (0, 0), 1.2), cv2.COLOR_BGR2LAB).astype(np.float32)
    cx, half = up.shape[1] // 2, size / 2
    best = (-1e9,)

    def pick(values, shifts):
        idx = np.rint(_CENTRES[:, :, None] + shifts).astype(int).clip(0, len(values) - 1)
        return np.sqrt(values[idx]).mean(axis=(1, 2))

    for dx in (-6, 0, 6):
        line = np.median(lab[:, cx + dx - 6:cx + dx + 7], axis=1)
        grad = np.zeros(len(line))
        grad[2:-2] = np.linalg.norm(line[4:] - line[:-4], axis=1)
        grad = np.convolve(np.minimum(grad, 26), np.ones(3) / 3, "same")
        score = pick(grad, np.array([-half, half])) - pick(grad, np.array([-.4, 0, .4]) * half) - abs(dx) * 0.004
        i = int(score.argmax())
        if score[i] > best[0]:
            best = (float(score[i]), dx, _START[i], _STEP[i])
    return best


def _pad_stats(up, dx, start, step, size):
    """Median colour (BGR) and flatness of every pad, plus the plastic in each gap."""
    cx = up.shape[1] // 2 + dx
    r = max(3, int(size * 0.26))
    colours, spread, plastic = [], [], []
    for i in range(PADS):
        cy = int(round(start + i * step))
        box = up[cy - r:cy + r + 1, cx - r:cx + r + 1].reshape(-1, 3).astype(np.float32)
        light = box.sum(1)
        box = box[light <= np.percentile(light, 85)]          # leave out glare
        colours.append(np.median(box, axis=0))
        spread.append(float(np.mean(np.std(box, axis=0))))
    return np.array(colours), np.array(spread)


def _white(up, inside, dx, start, step, size):
    """Colour of the bare plastic handle next to the last pad."""
    cx = up.shape[1] // 2 + dx
    r = max(3, int(size * 0.2))
    a, b = int(start + 9.8 * step), int(start + 13 * step)
    area, ok = up[a:b, cx - r:cx + r + 1], inside[a:b, cx - r:cx + r + 1] > 250
    rows = [np.median(area[y], axis=0) for y in range(len(area)) if ok[y].all()]
    return np.array(rows, np.float32)


def read_pads(img, every=False):
    """Best position of the ten-pad grid, or all positions from best to worst."""
    blobs = _blobs(img)
    found = []
    for score, origin, vec, first, last, size in _lines(blobs):
        for flip in (False, True):
            o, v = (origin + vec * last, -vec) if flip else (origin + vec * first, vec)
            px = float(np.clip(size / np.hypot(*v) * UNIT, UNIT * 0.5, UNIT * 0.92))
            for shift in (-2, -1, 0, 1, 2):
                up, M, inside = _upright(img, o + v * shift, v)
                if (inside[[TOP * UNIT, (TOP + PADS - 1) * UNIT], up.shape[1] // 2] < 250).any():
                    continue
                fit, dx, start, step = _refine(up, px)
                colours, spread = _pad_stats(up, dx, start, step, px)
                white = _white(up, inside, dx, start, step, px)
                if len(white) < UNIT * 0.8:
                    continue
                # a short handle: stop where it ends (table, fingers, glass)
                jump = np.abs(white - np.median(white[:UNIT], axis=0)).mean(axis=1) > 45
                if jump[UNIT:].any():
                    white = white[:UNIT + int(np.argmax(jump[UNIT:])) - 3]
                w = np.median(white, axis=0)
                smooth = float(np.mean(np.abs(white - w)))
                lab = cv2.cvtColor(np.uint8([np.vstack([w, colours])]), cv2.COLOR_BGR2LAB)[0].astype(float)
                contrast = np.linalg.norm((lab[1:] - lab[0]) * [0.4, 1, 1], axis=1)
                chroma = np.hypot(*(lab[0, 1:] - 128))
                # every pad must lie inside the photo
                cx = up.shape[1] // 2 + dx
                rows = np.rint(start + np.arange(PADS) * step).astype(int)
                if (inside[rows, cx] < 250).any():
                    continue
                # the gaps between pads show the same plastic as the handle
                gaps = np.array([np.median(up[int(start + (g + .5) * step) - 2:int(start + (g + .5) * step) + 3,
                                              cx - 4:cx + 5].reshape(-1, 3), axis=0) for g in range(PADS - 1)])
                glab = cv2.cvtColor(np.uint8([gaps]), cv2.COLOR_BGR2LAB)[0].astype(float)
                # printed text or a shadow can make the handle too dark: then trust the gaps
                bright = np.median(gaps[np.argsort(gaps.sum(1))[-4:]], axis=0)
                ref = bright if bright.mean() > w.mean() * 1.06 else w
                gap = float(np.mean(np.minimum(np.linalg.norm((glab - lab[0]) * [0.3, 1, 1], axis=1), 20)))
                total = (fit * 1.1 + min(score, 14) * 0.25 - max(0, smooth - 2.5) * 0.5 - max(0, chroma - 8) * 0.15
                         + np.minimum(contrast, 8).mean() * 0.22 - np.mean(np.minimum(spread, 20)) * 0.05
                         + w.mean() * 0.006 - 2.0 * np.sum(contrast < 3) - gap * 0.22)
                found.append(dict(total=total, fit=fit, line=score, up=up, M=M, dx=dx, start=start, step=step, size=px,
                                  colours=colours, spread=spread, white=w, smooth=smooth, contrast=contrast, ref=ref,
                                  chroma=chroma))
    found.sort(key=lambda f: -f["total"])
    return found if every else found[0] if found else None


def _snap(found):
    """Locks one box on every pad. The boxes share one size and follow a smooth line, so a pale pad
    without clear edges is held in place by its neighbours. Returns centre x, centre y, width, height."""
    up = cv2.GaussianBlur(found["up"], (0, 0), 0.9)
    lab = cv2.cvtColor(up, cv2.COLOR_BGR2LAB).astype(np.float32) * np.float32([0.7, 1.2, 1.2])
    H, W = lab.shape[:2]
    i = np.arange(PADS)
    mid = i - (PADS - 1) / 2
    cx = np.full(PADS, W / 2 + found["dx"])
    cy = found["start"] + i * found["step"]
    w = h = found["size"]

    def edges(line):                                   # strength of a colour step along one line
        g = np.zeros(len(line))
        g[2:-2] = np.linalg.norm(line[4:] - line[:-4], axis=1)
        return np.sqrt(np.minimum(g, 22))

    for _ in range(2):
        # up and down
        rows = []
        for k in i:
            x0, r = int(round(cx[k])), int(w * 0.28)
            rows.append(edges(np.median(lab[:, max(0, x0 - r):x0 + r + 1], axis=1)))
        rows = np.array(rows)
        a, b, c, s = [g.ravel() for g in np.meshgrid(np.arange(-9, 9.5, 0.75), np.arange(-1.2, 1.25, 0.2),
                                                     (-0.16, -0.08, 0, 0.08, 0.16), np.arange(22, 37, 1.0), indexing="ij")]
        ys = cy + a[:, None] + b[:, None] * mid + c[:, None] * (mid ** 2 - 8.25)
        pick = lambda y: rows[i, np.rint(y).astype(int).clip(0, H - 1)]          # noqa: E731
        val = (pick(ys - s[:, None] / 2) + pick(ys + s[:, None] / 2) - pick(ys)).mean(1) - np.abs(a) * 0.006 - np.abs(c) * 0.25
        n = int(val.argmax())
        cy, h = ys[n], s[n]
        # left and right
        cols = []
        for k in i:
            y0, r = int(round(cy[k])), int(h * 0.28)
            cols.append(edges(np.median(lab[max(0, y0 - r):y0 + r + 1], axis=0)))
        cols = np.array(cols)
        a, b, s = [g.ravel() for g in np.meshgrid(np.arange(-11, 11.5, 0.75), np.arange(-1.0, 1.05, 0.125),
                                                  np.arange(22, 39, 1.0), indexing="ij")]
        xs = cx + a[:, None] + b[:, None] * mid
        pick = lambda x: cols[i, np.rint(x).astype(int).clip(0, W - 1)]          # noqa: E731
        val = (pick(xs - s[:, None] / 2) + pick(xs + s[:, None] / 2) - pick(xs)).mean(1) - np.abs(a) * 0.006 \
            - np.abs(s - h) * 0.012
        n = int(val.argmax())
        cx, w = xs[n], s[n]
    return cx, cy, float(w), float(h)


def _pad_colours(up, boxes, grow=0.27, move=(0, 0)):
    """Median colour (BGR) in the middle of every box, without the brightest 15% (glare)."""
    cx, cy, w, h = boxes
    rx, ry = max(3, int(w * grow)), max(3, int(h * grow))
    out = []
    for x, y in zip(cx + move[0] * w, cy + move[1] * h):
        x, y = int(round(x)), int(round(y))
        box = up[max(0, y - ry):y + ry + 1, max(0, x - rx):x + rx + 1].reshape(-1, 3).astype(np.float32)
        light = box.sum(1)
        out.append(np.median(box[light <= np.percentile(light, 85)], axis=0))
    return np.array(out)


def photo_quality(img, found):
    """Simple checks on sharpness, light and glare around the strip."""
    up, px = found["up"], found["size"]
    cx = up.shape[1] // 2 + found["dx"]
    r = int(px * 0.55)
    zone = up[int(found["start"] - px):int(found["start"] + 9 * found["step"] + px), cx - r:cx + r]
    bright = float(found["white"].mean())
    glare = float((zone.min(axis=2) > 250).mean())
    notes = []
    if found["fit"] < 1.7:
        notes.append("The pad edges are soft. Hold the phone still and tap to focus.")
    if bright < 95:
        notes.append("The photo is dark. Move closer to a window.")
    if glare > 0.12 or bright > 250:
        notes.append("There is strong glare. Turn the strip a little away from the light.")
    tint = found["white"] / max(bright, 1)
    if tint.max() - tint.min() > 0.28:
        notes.append("The light is very coloured. White daylight gives the best colours.")
    return {"good": not notes, "notes": notes, "brightness": round(bright), "edge": round(found["fit"], 2)}


def read_strip(path_or_image):
    """Full reading of one photo. Raises StripError with a helpful text if it can't be trusted."""
    import chart
    img = load_image(path_or_image) if isinstance(path_or_image, str) else path_or_image
    every = read_pads(img, every=True)
    places = [f for f in every if f["total"] >= 2.0 and f["smooth"] <= 9]
    # On a white table both ends look like the handle. If the best place does not fit the colour
    # chart, the next ones (for example upside down) get a chance. A place with a doubtful handle
    # (short, or with printed text) needs a much better match.
    tries = [(f, 14, 0.12) for f in places if f["total"] > places[0]["total"] - 4][:20]
    tries += [(f, 11.5, 0.42) for f in every if f["fit"] > 2.0][:60]
    for found, limit, certain in tries:
        colours = chart.white_balance(found["colours"][:, ::-1], found["ref"][::-1])
        layout, sure, cost, pads = chart.read_levels(colours)
        if cost <= limit and sure > certain and np.mean([p["distance"] < 18 for p in pads]) >= 0.7:
            break
    else:
        if not places:
            raise StripError("No 10-pad test strip was found. Lay the strip flat on a plain surface, "
                             "keep all ten pads and some of the white handle in the photo, and try again.")
        raise StripError("Ten pads were found, but they do not fit a strip type we know, so we will not guess a result. "
                         "Use an H10 or Multistix 10 SG type strip in white light and try again.")
    # lock the boxes on the pads, then read the final colours
    boxes = _snap(found)
    white = found["ref"][::-1]
    read = lambda grow, move, light: chart.read_levels(chart.white_balance(                            # noqa: E731
        _pad_colours(found["up"], boxes, grow, move)[:, ::-1], white * light), layout)
    _, sure, cost, pads = read(0.27, (0, 0), 1.0)
    # second opinion: read every pad 24 more times with another spot, size and brightness
    again = [read(g, m, b)[3] for g in (0.18, 0.32) for m in ((-.1, 0), (.1, 0), (0, -.1), (0, .1)) for b in (0.95, 1.0, 1.05)]
    inv = cv2.invertAffineTransform(found["M"])
    cx, cy, w, h = boxes
    for i, pad in enumerate(pads):
        pad["agree"] = int(sum(r[i]["level"] == pad["level"] for r in again))
        pad["tries"] = len(again)
        if pad["agree"] < 0.75 * len(again):
            pad["match"] = "close call"
        x, y = cx[i], cy[i]
        box = np.array([[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]])
        pad["box"] = np.round(box @ inv[:, :2].T + inv[:, 2], 1).tolist()
    angle = float(np.degrees(np.arctan2(inv[0, 1], inv[1, 1])))
    quality = photo_quality(img, found)
    if layout == "leu_first":
        quality["notes"].append("This is a Multistix 10 SG type strip. Uronexa was only tried with two real strips "
                                "of this type, so please compare the colours with the bottle.")
    return {"pads": pads, "family": layout, "layout": chart.LAYOUTS[layout]["name"], "match_error": round(cost, 1),
            "quality": quality, "angle": round(angle, 1),
            "size": [img.shape[1], img.shape[0]], "image": img, "upright": found["up"]}
