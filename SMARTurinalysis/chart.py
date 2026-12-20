"""Colour chart, strip layouts, colour matching and the score.

The colours are what each pad looks like after the photo is white balanced.
They are screen colours made for this project, not a maker's certified chart.
If you use another strip brand, change the numbers here and run the tests again.
"""
import cv2
import numpy as np

# (colour, result, value, is it normal?)
CHART = {
    "Urobilinogen": [((244, 226, 204), "Normal", "0.2 mg/dL", True), ((243, 196, 172), "Raised", "2 mg/dL", False),
                     ((235, 160, 145), "High", "4 mg/dL", False), ((215, 112, 112), "Very high", "8 mg/dL", False)],
    "Bilirubin": [((236, 221, 190), "Negative", "0", True), ((222, 190, 148), "Small", "1 mg/dL", False),
                  ((205, 162, 128), "Moderate", "2 mg/dL", False), ((176, 128, 110), "Large", "4 mg/dL", False)],
    "Ketones": [((220, 201, 172), "Negative", "0", True), ((222, 172, 160), "Trace", "5 mg/dL", True),
                ((204, 130, 138), "Small", "15 mg/dL", False), ((164, 78, 108), "Moderate", "40 mg/dL", False),
                ((112, 42, 78), "Large", "80 mg/dL", False)],
    "Blood": [((222, 172, 70), "Negative", "0", True), ((188, 170, 72), "Trace", "10 cells/µL", True),
              ((142, 150, 72), "Small", "25 cells/µL", False), ((96, 122, 72), "Moderate", "80 cells/µL", False),
              ((52, 84, 66), "Large", "200 cells/µL", False)],
    "Protein": [((224, 202, 112), "Negative", "0", True), ((206, 204, 124), "Trace", "15 mg/dL", True),
                ((180, 194, 130), "1+", "30 mg/dL", False), ((142, 178, 138), "2+", "100 mg/dL", False),
                ((104, 160, 142), "3+", "300 mg/dL", False), ((66, 132, 130), "4+", "2000 mg/dL", False)],
    "Nitrite": [((235, 213, 190), "Negative", "0", True), ((236, 168, 180), "Positive", "found", False)],
    "Leukocytes": [((222, 214, 190), "Negative", "0", True), ((204, 190, 184), "Trace", "15 cells/µL", True),
                   ((178, 156, 170), "Small", "70 cells/µL", False), ((146, 116, 150), "Moderate", "125 cells/µL", False),
                   ((106, 74, 124), "Large", "500 cells/µL", False)],
    "Glucose": [((146, 212, 200), "Negative", "0", True), ((182, 206, 158), "Trace", "100 mg/dL", True),
                ((168, 184, 98), "1+", "250 mg/dL", False), ((166, 148, 66), "2+", "500 mg/dL", False),
                ((148, 108, 56), "3+", "1000 mg/dL", False), ((112, 72, 46), "4+", "2000 mg/dL", False)],
    "Specific gravity": [((62, 112, 116), "Very dilute", "1.000", True), ((92, 132, 108), "Dilute", "1.005", True),
                         ((122, 150, 108), "Normal", "1.010", True), ((150, 168, 112), "Normal", "1.015", True),
                         ((176, 186, 120), "Normal", "1.020", True), ((200, 204, 142), "Normal", "1.025", True),
                         ((218, 192, 96), "Concentrated", "1.030", True)],
    "pH": [((238, 162, 112), "Acidic", "5.0", True), ((232, 180, 116), "Acidic", "6.0", True),
           ((218, 190, 126), "Normal", "6.5", True), ((178, 184, 112), "Neutral", "7.0", True),
           ((126, 162, 116), "Alkaline", "8.0", True), ((74, 120, 124), "Very alkaline", "9.0", False)],
}

# The same level can look paler or stronger (dry pads, glare), so some levels have more than one colour.
MORE = {"Blood": {0: [(244, 208, 144), (248, 196, 40), (219, 181, 97)]},
        "Protein": {0: [(231, 215, 159)], 2: [(206, 214, 171)]},
        "pH": {0: [(255, 190, 125)]}}

# Multistix 10 SG type strips have the same tests, but their own colours and more steps.
CHART_LEU = {
    "Leukocytes": [((240, 235, 205), "Negative", "0", True), ((220, 210, 185), "Trace", "15 cells/µL", True),
                   ((195, 170, 175), "Small", "70 cells/µL", False), ((160, 125, 155), "Moderate", "125 cells/µL", False),
                   ((115, 75, 130), "Large", "500 cells/µL", False)],
    "Nitrite": [((252, 249, 240), "Negative", "0", True), ((246, 188, 200), "Positive", "found", False)],
    "Urobilinogen": [((255, 213, 160), "Normal", "0.2 to 1 mg/dL", True), ((243, 160, 135), "Raised", "2 mg/dL", False),
                     ((235, 125, 112), "High", "4 mg/dL", False), ((225, 88, 92), "Very high", "8 mg/dL", False)],
    "Protein": [((232, 230, 120), "Negative", "0", True), ((200, 216, 100), "Trace", "15 mg/dL", True),
                ((165, 204, 112), "1+", "30 mg/dL", False), ((122, 194, 120), "2+", "100 mg/dL", False),
                ((88, 176, 140), "3+", "300 mg/dL", False), ((48, 140, 125), "4+", "2000 mg/dL", False)],
    "pH": [((240, 125, 45), "Acidic", "5.0", True), ((250, 165, 60), "Acidic", "6.0", True),
           ((222, 188, 72), "Normal", "6.5", True), ((162, 172, 62), "Neutral", "7.0", True),
           ((55, 135, 100), "Alkaline", "8.0", True), ((8, 112, 122), "Very alkaline", "8.5", False)],
    "Blood": [((248, 196, 30), "Negative", "0", True), ((196, 182, 40), "Trace", "10 cells/µL", True),
              ((130, 156, 45), "Small", "25 cells/µL", False), ((82, 130, 60), "Moderate", "80 cells/µL", False),
              ((30, 76, 52), "Large", "200 cells/µL", False)],
    "Specific gravity": [((10, 74, 88), "Very dilute", "1.000", True), ((52, 100, 80), "Dilute", "1.005", True),
                         ((96, 120, 62), "Normal", "1.010", True), ((128, 138, 52), "Normal", "1.015", True),
                         ((158, 152, 46), "Normal", "1.020", True), ((184, 166, 40), "Normal", "1.025", True),
                         ((214, 176, 36), "Concentrated", "1.030", True)],
    "Ketones": [((236, 200, 170), "Negative", "0", True), ((238, 164, 152), "Trace", "5 mg/dL", True),
                ((205, 108, 122), "Small", "15 mg/dL", False), ((150, 50, 86), "Moderate", "40 mg/dL", False),
                ((82, 20, 50), "Large", "80 mg/dL or more", False)],
    "Bilirubin": [((248, 228, 200), "Negative", "0", True), ((224, 200, 162), "Small", "1 mg/dL", False),
                  ((202, 174, 142), "Moderate", "2 mg/dL", False), ((176, 146, 122), "Large", "4 mg/dL", False)],
    "Glucose": [((92, 202, 202), "Negative", "0", True), ((118, 190, 130), "Trace", "100 mg/dL", True),
                ((126, 160, 70), "1+", "250 mg/dL", False), ((134, 114, 44), "2+", "500 mg/dL", False),
                ((112, 74, 36), "3+", "1000 mg/dL", False), ((62, 38, 28), "4+", "2000 mg/dL or more", False)],
}

MORE_LEU = {"Protein": {0: [(246, 242, 172)]}, "Glucose": {0: [(62, 178, 182)]}, "Blood": {0: [(252, 222, 60)]}}

# Order of the pads from the free tip to the handle.
LAYOUTS = {
    "uro_first": {"name": "Urobilinogen first (H10 type)", "chart": CHART,
                  "pads": ["Urobilinogen", "Bilirubin", "Ketones", "Blood", "Protein", "Nitrite",
                           "Leukocytes", "Glucose", "Specific gravity", "pH"]},
    "leu_first": {"name": "Leukocytes first (Multistix 10 SG type)", "chart": CHART_LEU,
                  "pads": ["Leukocytes", "Nitrite", "Urobilinogen", "Protein", "pH", "Blood",
                           "Specific gravity", "Ketones", "Bilirubin", "Glucose"]},
}

WEIGHT = np.array([0.55, 1.0, 1.0])      # shadows change lightness more than colour
PLASTIC = 245.0                          # brightness given to the white plastic


def to_lab(rgb):
    rgb = np.atleast_2d(np.asarray(rgb, np.float32)) / 255
    return cv2.cvtColor(rgb[None], cv2.COLOR_RGB2LAB)[0]


_LAB = {"uro_first": {k: [to_lab([lv[0]] + MORE.get(k, {}).get(i, [])) * WEIGHT for i, lv in enumerate(v)] for k, v in CHART.items()},
        "leu_first": {k: [to_lab([lv[0]] + MORE_LEU.get(k, {}).get(i, [])) * WEIGHT for i, lv in enumerate(v)]
                      for k, v in CHART_LEU.items()}}


def _linear(v):
    v = np.asarray(v, np.float64) / 255
    return np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)


def _screen(v):
    v = np.clip(v, 0, 1)
    return np.where(v <= 0.0031308, v * 12.92, 1.055 * v ** (1 / 2.4) - 0.055) * 255


def white_balance(rgb, white):
    """Makes the strip's plastic neutral, so warm or cold light matters less."""
    return _screen(_linear(rgb) * _linear(PLASTIC) / np.maximum(_linear(white), 1e-3))


def match(name, rgb, layout="uro_first"):
    here = to_lab(rgb)[0] * WEIGHT
    d = np.array([np.linalg.norm(level - here, axis=1).min() for level in _LAB[layout][name]])
    order = np.argsort(d)
    best = int(order[0])
    margin = float((d[order[1]] - d[best]) / (d[order[1]] + d[best] + 1e-6))     # 0 = tie, 1 = exact
    return best, float(d[best]), margin


def read_levels(colours, layout="auto"):
    """Names every pad. Returns (layout id, how sure the layout is 0-1, list of results)."""
    cost = {}
    for key, info in LAYOUTS.items():
        cost[key] = float(np.mean([min(match(n, c, key)[1], 40) for n, c in zip(info["pads"], colours)]))
    chosen = layout if layout in LAYOUTS else min(cost, key=cost.get)
    other = min(v for k, v in cost.items() if k != chosen)
    sure = float(np.clip((other - cost[chosen]) / (other + 1e-6), 0, 1))
    out = []
    for i, (name, rgb) in enumerate(zip(LAYOUTS[chosen]["pads"], colours)):
        level, dist, margin = match(name, rgb, chosen)
        levels = LAYOUTS[chosen]["chart"][name]
        colour, result, value, normal = levels[level]
        clear = dist < 13 and margin > 0.16
        out.append({"name": name, "pad": i + 1, "level": level, "levels": len(levels), "result": result,
                    "value": value, "normal": normal, "match": "clear" if clear else "close call",
                    "distance": round(dist, 1), "color": "#%02x%02x%02x" % tuple(int(round(v)) for v in np.clip(rgb, 0, 255)),
                    "chart_color": "#%02x%02x%02x" % colour})
    return chosen, sure, cost[chosen], out


RULES = {  # points, area of the body, reason
    "Nitrite": (35, "Urinary tract", "Nitrite was found. Some bacteria make it."),
    "Leukocytes": (25, "Urinary tract", "White blood cells are above trace. This can come with an infection or irritation."),
    "Blood": (25, "Kidney", "Blood is above trace. Stones, infection or hard exercise can cause it."),
    "Protein": (20, "Kidney", "Protein is above trace. The kidneys may need a check."),
    "Glucose": (20, "Sugar balance", "Glucose is above trace. A blood sugar test can explain it."),
    "Ketones": (15, "Sugar balance", "Ketones are above trace. Fasting, a low-carb diet or diabetes can cause it."),
    "Bilirubin": (15, "Liver", "Bilirubin was found. It is usually not in urine."),
    "Urobilinogen": (10, "Liver", "Urobilinogen is above normal. It can be linked to the liver or blood cells."),
}


def score(results):
    """Adds fixed points for every result that is not normal. Nothing is hidden or learned."""
    reasons, areas = [], {a: 0 for a in ("Urinary tract", "Kidney", "Sugar balance", "Liver")}
    for r in results:
        if r["name"] in RULES and not r["normal"]:
            points, area, text = RULES[r["name"]]
            reasons.append({"name": r["name"], "points": points, "area": area, "text": text,
                            "close_call": r["match"] == "close call"})
            areas[area] += points
    total = min(100, sum(r["points"] for r in reasons))
    band = ("Nothing stands out" if total <= 10 else "Worth a repeat test" if total <= 30
            else "Show this to a doctor" if total <= 60 else "See a doctor soon")
    return {"score": total, "band": band, "reasons": sorted(reasons, key=lambda r: -r["points"]), "areas": areas}
