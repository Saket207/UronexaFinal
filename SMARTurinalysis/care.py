"""What every pad means, and what to do next.

The plan is made with fixed rules, not with AI. Every step names the public health page it comes from.
It is general information. It can't replace a doctor, and the app says so.
"""

SOURCES = {
    "blood": ("NHS: Blood in urine", "https://www.nhs.uk/symptoms/blood-in-urine/"),
    "uti": ("NHS: Urinary tract infections", "https://www.nhs.uk/conditions/urinary-tract-infections-utis/"),
    "protein": ("MedlinePlus: Protein in urine", "https://medlineplus.gov/lab-tests/protein-in-urine/"),
    "morning": ("NHS North Bristol: Protein in urine, what to test", "https://www.nbt.nhs.uk/sites/default/files/document/Investigation%20of%20Proteinuria%20in%20non-pregnant%20adults.pdf"),
    "albumin": ("NIDDK: Albumin in the urine", "https://www.niddk.nih.gov/health-information/kidney-disease/chronic-kidney-disease-ckd/tests-diagnosis/albuminuria-albumin-urine"),
    "ketones": ("MedlinePlus: Ketones in urine", "https://medlineplus.gov/lab-tests/ketones-in-urine/"),
    "glucose": ("MedlinePlus: Glucose in urine", "https://medlineplus.gov/lab-tests/glucose-in-urine-test/"),
    "bilirubin": ("MedlinePlus: Bilirubin in urine", "https://medlineplus.gov/lab-tests/bilirubin-in-urine/"),
    "urobilinogen": ("MedlinePlus: Urobilinogen in urine", "https://medlineplus.gov/lab-tests/urobilinogen-in-urine/"),
    "nitrite": ("MedlinePlus: Nitrites in urine", "https://medlineplus.gov/lab-tests/nitrites-in-urine/"),
    "gravity": ("MedlinePlus: Specific gravity", "https://medlineplus.gov/ency/article/003587.htm"),
    "ph": ("MedlinePlus: Urine pH", "https://medlineplus.gov/ency/article/003583.htm"),
}

# organ = the part that lights up in the 3D body
INFO = {
    "Leukocytes": dict(organ="bladder", short="White blood cells",
                       what="White blood cells fight infection. Healthy urine has very few of them.",
                       high="They often rise with a urinary infection or with irritation in the bladder or kidneys.",
                       fool="A sample that touched the skin can look positive.", source="uti"),
    "Nitrite": dict(organ="bladder", short="A sign of bacteria",
                    what="Some bacteria turn nitrate from food into nitrite. Normal urine has none.",
                    high="A pink pad usually means bacteria in the bladder or kidneys.",
                    fool="A negative pad does not rule out an infection, because some bacteria don't make nitrite.", source="nitrite"),
    "Urobilinogen": dict(organ="liver", short="Made from old red blood cells",
                         what="The body makes it when it breaks down bilirubin. A small amount is normal.",
                         high="A high value can come from liver disease, or when many red blood cells break down.",
                         fool="Some medicines change the colour of this pad.", source="urobilinogen"),
    "Protein": dict(organ="kidneys", short="Should stay in the blood",
                    what="Healthy kidneys keep protein in the blood. Only very little gets into urine.",
                    high="If it stays high over time, the kidney filters may be damaged.",
                    fool="Hard exercise, stress, fever or too little water can raise it for a short time.", source="protein"),
    "pH": dict(organ="kidneys", short="How acidic the urine is",
               what="The kidneys keep the body's acid in balance. Normal urine is between 4.6 and 8.0.",
               high="A high value can come with an infection, vomiting or a kidney problem. A low value can come with fasting or diarrhoea.",
               fool="Food changes it for days. Old urine also turns less acidic.", source="ph"),
    "Blood": dict(organ="kidneys", short="Often too little to see",
                  what="The pad reacts to red blood cells and to haemoglobin, even when the urine looks normal.",
                  high="Infection, kidney stones or an enlarged prostate can cause it. It always needs a check, because it can also be a sign of cancer.",
                  fool="A period or hard exercise just before the test can turn it positive.", source="blood"),
    "Specific gravity": dict(organ="kidneys", short="How concentrated the urine is",
                             what="It shows how much is dissolved in the urine. The normal range is 1.005 to 1.030.",
                             high="A high value often means too little water. A very low value often means a lot of water.",
                             fool="Very thin urine can hide small amounts of protein, blood or sugar.", source="gravity"),
    "Ketones": dict(organ="pancreas", short="Made when the body burns fat",
                    what="The body makes ketones when it burns fat and not sugar.",
                    high="Fasting, a keto diet, long vomiting or hard exercise can do this. With diabetes, high ketones can be dangerous.",
                    fool="Skipping meals before the test can be enough.", source="ketones"),
    "Bilirubin": dict(organ="liver", short="A yellow pigment from the liver",
                      what="The liver sends it into the gut. It is normally not in urine at all.",
                      high="It can be an early sign of a liver problem or a blocked bile duct.",
                      fool="Light destroys it, so an old sample can look negative.", source="bilirubin"),
    "Glucose": dict(organ="pancreas", short="Sugar",
                    what="The kidneys take sugar back into the blood. Urine has little or none.",
                    high="Diabetes is the most common cause. It is also common in pregnancy.",
                    fool="A large meal, vitamin C and some medicines can change the result.", source="glucose"),
}

# questions on the result page: key, text, only asked when one of these pads is not normal (None = always)
QUESTIONS = [
    ("burning", "It burns or stings when I pee"),
    ("fever", "I have a fever, shivering, or pain in my back or side"),
    ("visible", "I can see blood in my urine"),
    ("pregnant", "I am pregnant"),
    ("diabetes", "I have diabetes"),
    ("older", "I am 65 or older"),
    ("male", "I am a man"),
    ("yellow", "My skin or eyes look yellow"),
    ("sick", "I am vomiting, confused or breathing fast"),
    ("exercise", "I did hard exercise in the last day"),
    ("period", "I am on my period"),
    ("fasting", "I skipped meals, or I eat very few carbs"),
]


def _step(text, why, source=None):
    s = {"text": text, "why": why}
    if source:
        s["source"], s["url"] = SOURCES[source]
    return s


def plan(pads, answers=()):
    """pads = list of {name, level, normal, ...}; answers = keys from QUESTIONS that are true."""
    a = set(answers)
    p = {x["name"]: x for x in pads}
    bad = {n for n, x in p.items() if not x["normal"]}
    level = lambda n: int(p.get(n, {}).get("level", 0))                      # noqa: E731
    today, days, clinic, later, signs, ask, tests = [], [], [], [], [], [], []
    rank, why = 0, []                                                        # 0 nothing, 1 repeat, 2 this week, 3 today, 4 now

    def need(r, text):
        nonlocal rank
        if r > rank:
            rank = r
            why.clear()
        if r == rank:
            why.append(text)

    infection = bad & {"Nitrite", "Leukocytes"}
    if infection:
        special = a & {"pregnant", "diabetes", "older", "male", "visible"}
        both = len(infection) == 2
        need(3 if special or "fever" in a else 2, "The strip shows signs that come with a urinary infection.")
        soon = special or "fever" in a
        (today if soon else days).insert(0, _step("See a doctor today about a possible urinary infection." if soon else "See a doctor or a pharmacist about a possible urinary infection.",
                          "Women aged 16 to 64 who are not pregnant can start with a pharmacist. Men, pregnant women, people over 65 "
                          "and people with diabetes should see a doctor quickly.", "uti"))
        today.append(_step("Drink enough water, so that your urine stays pale. Rest.", "This is the usual self-care for a urinary infection.", "uti"))
        tests.append(_step("Urine culture", "It shows which bacteria are there and which antibiotic works.", "nitrite"))
        ask.append("Do I need an antibiotic now, or can we wait for the culture?")
        signs.append("Fever, shivering, or pain in your back just under the ribs")
        signs.append("You feel confused or very sleepy")
        if not both:
            later.append(_step("If it burns when you pee, get checked even if a later strip looks normal.",
                               "A strip can miss an infection.", "nitrite"))
    elif "burning" in a:
        need(2, "It burns when you pee, and a normal strip can't rule out an infection.")
        days.append(_step("See a doctor or a pharmacist about the burning.", "Some bacteria don't change the strip.", "nitrite"))
        tests.append(_step("Urine culture", "It finds bacteria that a strip can miss.", "nitrite"))

    if "Blood" in bad or "visible" in a:
        if "visible" in a:
            need(3, "You can see blood in your urine.")
            today.insert(0, _step("Ask for an urgent doctor's appointment today.", "Blood that you can see must always be checked, because it can be a sign of cancer.", "blood"))
        else:
            need(2, "The blood pad is above trace.")
            if a & {"period", "exercise"}:
                days.append(_step("Test again in a few days, " + ("after your period." if "period" in a else "without hard exercise the day before."),
                                  "This can turn the blood pad positive without any illness.", "blood"))
            days.append(_step("Book a doctor's visit about the blood result.", "The doctor will look for infection, stones or another cause.", "blood"))
        tests += [_step("Urine sample in the lab", "A microscope shows if there are really red blood cells.", "blood"),
                  _step("Blood test for the kidneys", "It shows how well the kidneys filter.", "blood")]
        ask.append("What is the most likely reason for the blood, and do I need a scan?")
        signs.append("You can see a lot of blood, or you can't pee")

    if "Protein" in bad:
        need(2 if level("Protein") >= 4 or "Blood" in bad or "pregnant" in a else 1, "Protein is above trace.")
        today.append(_step("Drink normally and skip hard exercise for a day.", "Both too little water and hard exercise can raise protein for a short time.", "protein"))
        days.append(_step("Repeat the test with your first urine of the morning.", "One high value is often harmless. A value that stays high is what matters.", "morning"))
        clinic.append(_step("If it is high again, ask for an albumin test (UACR).", "More than 30 mg/g is higher than normal and needs a kidney check.", "albumin"))
        tests.append(_step("Albumin to creatinine ratio (UACR)", "It measures exactly how much protein gets through.", "albumin"))
        ask.append("Should we check my blood pressure and kidney function?")
        if "pregnant" in a:
            today.insert(0, _step("Call your midwife or maternity doctor today.", "Protein in pregnancy should always be checked together with blood pressure."))
            need(3, "Protein in pregnancy should be checked quickly.")

    if "Glucose" in bad:
        need(2, "There is sugar in the urine.")
        days.append(_step("Get a blood sugar test.", "A urine strip can't diagnose diabetes. A blood test can.", "glucose"))
        tests.append(_step("Blood glucose and HbA1c", "They show your sugar now, and over the last months.", "glucose"))
        ask.append("Could this be diabetes, or one of my medicines?")

    if "Ketones" in bad:
        danger = level("Ketones") >= 3 and ("Glucose" in bad or "diabetes" in a)
        if danger or ("diabetes" in a):
            need(3, "Ketones are high" + (" together with sugar." if "Glucose" in bad else " and you have diabetes."))
            today.insert(0, _step("Call a doctor today and tell them about the ketones" + (" and the sugar." if "Glucose" in bad else "."),
                               "High ketones with high sugar can turn into ketoacidosis, which is an emergency.", "ketones"))
        elif "fasting" in a:
            need(1, "Ketones are raised, which is usual after fasting.")
            today.append(_step("Eat a normal meal, drink water, and test again tomorrow.", "Fasting and low-carb food raise ketones.", "ketones"))
        else:
            need(1, "Ketones are above trace.")
            today.append(_step("Eat and drink normally, and test again tomorrow.", "Skipped meals, vomiting or hard exercise can raise ketones.", "ketones"))
        signs.append("Vomiting, strong stomach pain, fast breathing or breath that smells of fruit")

    if bad & {"Bilirubin", "Urobilinogen"} or "yellow" in a:
        need(3 if "yellow" in a else 2, "Your skin or eyes look yellow." if "yellow" in a else "A pad that belongs to the liver is not normal.")
        (today if "yellow" in a else days).insert(0, _step("Ask a doctor for a liver blood test" + (" today." if "yellow" in a else " this week."),
                          "Bilirubin in urine can be an early sign of a liver or bile duct problem.", "bilirubin"))
        tests.append(_step("Liver function panel", "One blood sample checks several liver values.", "bilirubin"))
        ask.append("Can one of my medicines affect my liver?")
        signs.append("Yellow skin or eyes, very dark urine or very pale stool")

    if p.get("Specific gravity", {}).get("value") == "1.030":
        today.append(_step("Drink a few more glasses of water today.", "Your urine is very concentrated, which often means too little water.", "gravity"))
    if p.get("Specific gravity", {}).get("value") in ("1.000", "1.005") and rank < 3:
        days.append(_step("Test once more with your first urine of the morning.", "Today's urine is very thin. That can hide small amounts of protein, blood or sugar.", "gravity"))
    if "pH" in bad:
        need(1, "The pH is above the normal range.")
        days.append(_step("Repeat the test with fresh urine.", "Urine that stands for hours turns less acidic. A high pH can also come with an infection.", "ph"))

    if "fever" in a and not infection:
        need(3, "You have a fever or pain in your back or side.")
        today.insert(0, _step("See a doctor today about the fever or pain.", "A normal strip does not explain it.", "uti"))
    if "sick" in a:
        need(4, "You are vomiting, confused or breathing fast.")
        today.insert(0, _step("Get emergency help now. In India, call 112.", "These can be signs of a serious infection or ketoacidosis.",
                              "ketones" if "Ketones" in bad else "uti"))

    close = [x["name"] for x in pads if x.get("match") == "close call" and x["name"] not in ("Specific gravity", "pH")]
    if close:
        days.append(_step("Take a second photo, or use a new strip, for: " + ", ".join(close) + ".",
                          "The colour was between two steps of the chart."))
    if not today:
        today.append(_step("Nothing to do today. Keep drinking normally.", "No pad needs a quick reaction."))
    if not days:
        days.append(_step("If you test for a reason, test again in one or two weeks at the same time of day.", "Two similar results say more than one."))
    if rank >= 1 and not clinic:
        clinic.append(_step("Take this report with you, with the photo and the values.", "The doctor can see every pad and how sure the reading is."))
    elif not clinic:
        clinic.append(_step("No visit is needed because of this strip.", "If you feel unwell, see a doctor anyway. A strip can't see everything."))
    later.append(_step("Save the result, and compare it with your next one.", "A change over time is more useful than one number."))
    signs = list(dict.fromkeys(signs + ["You feel seriously ill, whatever the strip says"]))
    title, text = {
        0: ("No action needed", "All pads that count are in the normal range."),
        1: ("Repeat the test", "This is often harmless. Check if it stays."),
        2: ("See a doctor this week", "It is not an emergency, but it should be checked."),
        3: ("See a doctor today", "Please don't wait for another strip."),
        4: ("Get help now", "Don't wait for an appointment."),
    }[rank]
    seen, unique = set(), []
    for t in tests:
        if t["text"] not in seen:
            seen.add(t["text"])
            unique.append(t)
    return {"rank": rank, "title": title, "text": text, "why": why,
            "steps": [{"when": "Today", "items": today}, {"when": "In the next days", "items": days},
                      {"when": "At the clinic", "items": clinic}, {"when": "After that", "items": later}],
            "tests": unique, "ask": ask or ["Do I need another test, or is this strip enough?"], "signs": signs}
