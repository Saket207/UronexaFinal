<div align="center">

<a href="https://cdn.jsdelivr.net/gh/Saket207/UronexaFinal@main/docs/uronexa-demo.mp4"><img src="docs/images/banner.webp" alt="Uronexa: the result page with a 3D body, a score of 20 and the ten pads of the strip" width="100%"></a>

<h1>Uronexa</h1>

**Take one photo of a urine test strip. See what every colour means, and what to do next.**

[Watch the demo](#demo) · [See the screens](#the-screens) · [How it works](#how-it-works) · [Test results](#test-results) · [Run it](#run-it) · [Limits](#limits)

</div>

> [!WARNING]
> **Uronexa is a student project, not a medical device.** No laboratory and no doctor has checked its results. Never use it to make a health decision. Please ask a doctor.

## Demo

<div align="center">

<a href="https://cdn.jsdelivr.net/gh/Saket207/UronexaFinal@main/docs/uronexa-demo.mp4"><img src="docs/images/demo-video.webp" alt="Play the Uronexa demo video" width="85%"></a>

*Press the picture to play it. 2 minutes 12 seconds, with voice and captions. [Download](docs/uronexa-demo.mp4)*

</div>

## The problem

A urine strip is cheap and fast, but reading it is hard. Ten small pads change to slightly different shades, and you compare them with a bottle by eye. On one chart, protein 1+ (not normal) and specific gravity 1.020 (normal) are almost the same green.

| Problem | What Uronexa does |
|---|---|
| Two shades look the same | Compares the numbers behind the colours and marks a close call |
| Yellow or dark light changes every colour | Corrects the light with the white plastic of the strip |
| The photo is crooked | Finds the strip at any angle and turns it straight |
| The names on the strip are hard to understand | Shows the organ in 3D and explains every pad in simple words |
| You don't know what to do next | Gives a step by step plan, with a source for the steps |
| A paper result can be changed | Locks a fingerprint of the result on a blockchain |

## The screens

<table>
  <tr>
    <td width="50%" valign="top"><img src="docs/images/read.webp" alt="Start page with a 3D phone above a strip"><br><b>1. Take a photo</b><br>Use the camera, choose a file, or drop it on the page. Seven sample strips are ready to try.</td>
    <td width="50%" valign="top"><img src="docs/images/body.webp" alt="3D body with the kidneys in orange and the ten pads"><br><b>2. See the result</b><br>The body shows where the result comes from. Press a pad and it turns to that organ.</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="docs/images/chart.webp" alt="The photo with a box on each pad, next to the colour charts"><br><b>3. Check every pad</b><br>Your pad from the photo sits next to its colour chart. Close calls are marked.</td>
    <td width="50%" valign="top"><img src="docs/images/towers.webp" alt="Ten 3D towers made of chart colours"><br><b>4. Turn the 3D graph</b><br>Each tower is one colour chart. The white card on top holds your own pad.</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="docs/images/plan.webp" alt="The plan with steps for today, the next days and the clinic"><br><b>5. Follow the plan</b><br>Today, in the next days, at the clinic. Say that you have a fever or are pregnant, and the plan changes.</td>
    <td width="50%" valign="top"><img src="docs/images/check.webp" alt="Two patterns of coloured squares that do not match"><br><b>6. Prove it was not changed</b><br>If one value in the report changes, the pattern is different.</td>
  </tr>
</table>

There is also a history with a 3D graph, a one-page print for the doctor, a listen button, a check with a second photo, and an optional chat helper.

## How it works

```mermaid
flowchart LR
  A[Photo] --> B[Find ten pads<br/>on one line]
  B --> C[Turn the<br/>strip straight]
  C --> D[Correct<br/>the light]
  D --> E[Match every pad<br/>with its chart]
  E --> F[Fixed rules:<br/>score and plan]
  F --> G[3D result]
  G -. optional .-> H[Fingerprint on<br/>a blockchain]
```

1. **Find.** OpenCV looks for small squares and searches for ten equal steps on one line, at any angle.
2. **Straighten.** The strip is turned upright, and one box locks onto each pad.
3. **Correct the light.** The white plastic shows how yellow or dark the light is.
4. **Match.** Each pad goes to the closest shade of its chart. This is done 25 times with small changes. If the answers differ, or two shades are equally close, the pad is marked as a close call.
5. **Refuse.** If the ten pads don't fit any known strip, Uronexa says so and does not guess.
6. **Explain.** Fixed rules make the score and the plan. There is no trained AI model in this part.

**Two strip types are supported:** H10 (urobilinogen first) and Multistix 10 SG (leukocytes first). Uronexa finds out which one it is. Strips with 11 or more pads are refused.

### The score

| Result | Points | Result | Points |
|---|:---:|---|:---:|
| Nitrite positive | 35 | Glucose above trace | 20 |
| Leukocytes above trace | 25 | Ketones above trace | 15 |
| Blood above trace | 25 | Bilirubin found | 15 |
| Protein above trace | 20 | Urobilinogen not normal | 10 |

The total stops at 100. pH and specific gravity are shown, but they add no points. The points were chosen for this project. They are not a medical score.

### The plan

The steps in [`care.py`](SMARTurinalysis/care.py) follow fixed rules. The facts come from public pages of the NHS, MedlinePlus and NIDDK, and the page is linked next to the step. Twelve yes or no questions can change the plan. No doctor has reviewed it.

## Test results

We took the seven sample photos and made 315 harder versions: turned, tilted, blurred, dark and in coloured light. Then we counted how often all ten pads were found in the right place.

| Photos | First version | Now |
|---|:---:|:---:|
| Good photo | 41.0% | **100%** |
| Normal phone photo (turned up to 25°, some blur and shadow) | 7.6% | **100%** |
| Very hard photo (any angle, strong blur, coloured light) | 0% | **90.5%** |
| Pictures without a strip that are refused (170) | 30.0% | **100%** |

When the strip was read, 95.5% to 98.1% of the pads had the same result as in the original photo, and more than 99% were at most one step away. Of the very hard photos, 4.8% were refused and 4.8% were read in the wrong place.

> [!IMPORTANT]
> These numbers measure the software, not medical accuracy. They come from only seven real photos: five H10 and two Multistix. All versions were made from these photos, and the reader was tuned on them. A fair medical test needs many new strips and a laboratory.

Run the same test with `python tests/benchmark.py`. The 170 pictures without a strip are private, so that row needs your own folder. All numbers are in [`benchmark_results.json`](SMARTurinalysis/tests/benchmark_results.json).

## Run it

You need [Python](https://www.python.org/downloads/) 3.10 or newer.

```bash
git clone https://github.com/Saket207/UronexaFinal.git
cd UronexaFinal/SMARTurinalysis
python -m venv venv
venv\Scripts\activate            # Windows
# source venv/bin/activate       # Mac and Linux
pip install -r requirements.txt
python app.py
```

Open **http://127.0.0.1:5000** and pick a sample strip. Everything except the blockchain and the chat works now.

<details>
<summary><b>Turn on the blockchain (optional)</b></summary>

<br>

You need [Node.js](https://nodejs.org) 18 or newer and the [MetaMask](https://metamask.io) browser extension.

```bash
cd UronexaFinal/contracts
npm install
npm run node            # keep this terminal open
npm run deploy          # in a second terminal, same folder
```

The contract must be at `0x5FbDB2315678afecb367f032d93F642f64180aa3`. It gets this address when it is the first thing on a fresh network.

When you press **Save on the blockchain**, Uronexa adds the local network to MetaMask. If your account has no test ETH, the local network gives it some for free. This only works on the local test network. Never use an account with real money here.

After a restart of the network, deploy again and clear the activity data in MetaMask.

</details>

<details>
<summary><b>Turn on the chat helper (optional)</b></summary>

<br>

Get a free key from [Google AI Studio](https://aistudio.google.com/apikey), set it in the terminal and start the server again.

```bash
set GEMINI_API_KEY=your_key          # Windows, Command Prompt
# $env:GEMINI_API_KEY="your_key"     # Windows, PowerShell
# export GEMINI_API_KEY="your_key"   # Mac and Linux
```

The key stays on the server. Your question and the result are sent to Google.

</details>

<details>
<summary><b>Run the tests</b></summary>

<br>

```bash
cd SMARTurinalysis && python -m unittest discover tests     # server and reader
cd contracts && npm test                                    # smart contract
```

</details>

## The code

```text
SMARTurinalysis/            the app (Flask, OpenCV, plain JavaScript, Three.js)
├── app.py                  pages and API
├── strip_reader.py         finds the strip and reads the colours
├── chart.py                colour charts, matching and score
├── care.py                 what every pad means, and the plan
├── samples/                seven real strip photos
├── templates/, static/     home page and reader, 3D views, fonts and pictures
└── tests/                  server tests and the accuracy test
contracts/                  the smart contract (Solidity, Hardhat)
docs/                       demo video and pictures
```

| API | What it does |
|---|---|
| `POST /analyze` | Reads the photo in the field `image`. Returns the pads, the score, the plan and the fingerprint |
| `POST /plan` | Makes the plan again with the answers to the short questions |
| `POST /fingerprint` | Makes the fingerprint of a saved report again |
| `POST /copilot` | Asks the chat helper. Needs `GEMINI_API_KEY` |
| `GET /accuracy` | The test results as JSON |

## Privacy

- The photo is read in memory and never saved.
- The history stays in your browser, without photos.
- Only the score and a SHA-256 fingerprint go on the blockchain. No name, no photo, no pad values.

## Limits

- **No laboratory test.** Nobody has compared Uronexa with a laboratory yet.
- **The colour charts were measured for this project.** Multistix was tried with only two real strips. Always compare with the chart on your own bottle.
- **Time matters.** A pad that is read too late has the wrong colour, and a photo can't show that.
- **The blockchain is a local test network.** When you stop it, the records are gone.
- **The chat helper is an AI.** It can be wrong.

## Credits

Made by [Saket Kumar](https://github.com/Saket207) and team.

- Strip photos 6 and 7: [J3D3, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Comp.Urine.Test.Strip.jpg), CC BY-SA 3.0, cut and made smaller
- 3D organs: [Human Reference Atlas](https://humanatlas.io), CC BY 4.0, made simpler
- Photos of people: [StockSnap](https://stocksnap.io), CC0, edited. The people are models
- Fonts: Besley and Figtree, SIL Open Font License
- Libraries in the repository: Three.js, Lenis, ethers and qrcode-generator, MIT License
- Voice in the demo video: an AI voice made with [VoiceStudio](https://github.com/debpalash/VoiceStudio)
