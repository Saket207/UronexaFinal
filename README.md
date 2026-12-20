<div align="center">

<a href="https://cdn.jsdelivr.net/gh/Saket207/UronexaFinal@main/docs/uronexa-demo.mp4"><img src="docs/images/banner.webp" alt="Uronexa: the result page with a 3D body, a score of 20 and the ten pads of the strip" width="100%"></a>

<h1>Uronexa</h1>

**Take one photo of a urine test strip. See what every colour means, and what to do next.**

### [Try it live: uronexa.vercel.app](https://uronexa.vercel.app)

[Watch the demo](#demo) · [See the screens](#the-screens) · [How it works](#how-it-works) · [Test results](#test-results) · [Run it](#run-it) · [Put it online](#put-it-online) · [Limits](#limits)

</div>

> [!WARNING]
> **Uronexa is a student project, not a medical device.** No laboratory and no doctor has checked its results. Never use it to make a health decision. Please ask a doctor.

## Demo

**Live:** [uronexa.vercel.app](https://uronexa.vercel.app). Pick a sample strip, or take a photo of your own. Records are saved on the Sepolia test network, in the contract [`0x3fC50c5aa575e40C9AF5e8397583e13E89A14971`](https://sepolia.etherscan.io/address/0x3fC50c5aa575e40C9AF5e8397583e13E89A14971). To save one, switch MetaMask to Sepolia and get a little free test ETH from a Sepolia faucet.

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

You need:

- [Python](https://www.python.org/downloads/) 3.10 or newer, for the website.
- [Node.js](https://nodejs.org) 18 or newer and the [MetaMask](https://metamask.io) browser extension, only for the blockchain part.

### 1. Start the website

```bash
git clone https://github.com/Saket207/UronexaFinal.git
cd UronexaFinal/SMARTurinalysis
python -m venv venv
venv\Scripts\activate            # Windows
# source venv/bin/activate       # Mac and Linux
pip install -r requirements.txt
python app.py
```

Open **http://127.0.0.1:5000** and pick a sample strip. Reading strips, the 3D views, the care plan, history and printing all work now. Keep this terminal open.

### 2. Start the blockchain (for "Save on the blockchain")

Open a **second terminal** and start the local test network. Keep it open the whole time.

```bash
cd UronexaFinal/contracts
npm install
npm run node
```

It prints 20 test accounts, each with a private key and 10000 test ETH. These keys are public. They only work on this local network.

Open a **third terminal** and put the contract on the network:

```bash
cd UronexaFinal/contracts
npm run deploy
```

It must print `UronexaLedger is at 0x5FbDB2315678afecb367f032d93F642f64180aa3`. The website looks for the contract at that address. If you see a different address, stop the network (Ctrl + C in the second terminal), start it again and deploy again before doing anything else.

### 3. Set up MetaMask (once)

1. Open MetaMask and choose **Add network → Add a network manually**:

   | Field | Value |
   |---|---|
   | Network name | Hardhat Local |
   | RPC URL | `http://127.0.0.1:8545` |
   | Chain ID | `31337` |
   | Currency symbol | ETH |

   If you skip this, the website asks MetaMask to add it when you first save. Have only **one** network with chain ID 31337. Delete any old "Localhost 8545" network.
2. Choose **Import account** and paste the private key of **Account #0** from the second terminal. It has test ETH, so it can pay for saves. Never send real money to this account.
3. Switch MetaMask to **Hardhat Local** and to the imported account.

### 4. Save a reading

1. Open **http://127.0.0.1:5000/app** and press **Ctrl + F5** once.
2. Pick a sample strip, or take a photo. The result page opens.
3. Scroll down to **Keep it, and prove it was not changed** and press **Save on the blockchain**.
4. MetaMask opens. Press **Confirm**.
5. A box shows the record number and a QR code. Press **Report file** to download the report.
6. To check it later, open **Check a record**, paste the number and choose the report file. It says **They match**, or **They do not match** if someone changed the file.

To list every saved record from the terminal, run `npm run records` in the `contracts` folder.

### Every time you start the blockchain again

The local network forgets everything when it stops. Each new start:

1. Run `npm run node`, then `npm run deploy` again.
2. In MetaMask, open **Settings → Advanced → Clear activity tab data**. MetaMask remembers the old network otherwise, and saves fail.
3. Records saved before the restart are gone. Save new ones.

### When saving does not work

| What you see | What to do |
|---|---|
| "The contract is not on this network yet" | Run `npm run deploy` in the `contracts` folder. |
| "The local test network did not answer" | The second terminal is closed or stopped. Run `npm run node`, then `npm run deploy`. |
| "MetaMask is on another network" | Choose **Hardhat Local** (chain ID 31337) in MetaMask. |
| "This wallet account has no test ETH" | Import Account #0 from the second terminal (step 3). |
| "MetaMask remembers an older test network" | **Settings → Advanced → Clear activity tab data** in MetaMask. |
| "MetaMask could not send it, so the local test network saved it…" | The record is saved, but not signed in MetaMask. Clear the activity tab data in MetaMask, reload the page and save again. |
| MetaMask does not open at all | Click the MetaMask icon in the browser bar. The window may be waiting there. |
| "MetaMask is needed" | Install MetaMask in this browser and reload. |

The backup in the last row only exists on the local test network. It never runs on a real network.

### Turn on the chat helper (optional)

Get a free key from [Google AI Studio](https://aistudio.google.com/apikey). Set it in the first terminal, then start `python app.py` again.

```bash
set GEMINI_API_KEY=your_key          # Windows, Command Prompt
# $env:GEMINI_API_KEY="your_key"     # Windows, PowerShell
# export GEMINI_API_KEY="your_key"   # Mac and Linux
```

The key stays on the server. Your question and the result are sent to Google. Without a key, everything else works and the chat says it is off.

### Run the tests

```bash
cd UronexaFinal/SMARTurinalysis
python -m unittest discover tests     # website and strip reader

cd ../contracts
npm test                              # smart contract
```

## Put it online

The website goes on [Vercel](https://vercel.com) and the contract on **Sepolia**, the free public Ethereum test network. Both are free. Do part 1 first.

The live site already uses the contract `0x3fC50c5aa575e40C9AF5e8397583e13E89A14971` on Sepolia, and the code uses it on Vercel by itself. On Vercel you only need to add `GEMINI_API_KEY` for the chat helper. Follow the steps below only to deploy your own copy.

### 1. Put the contract on Sepolia

1. In MetaMask, turn on **Show test networks** and choose **Sepolia**.
2. Create a **new account** only for this. Never use an account that holds real money.
3. Get free Sepolia test ETH for that account from a faucet, for example the [Google Cloud Sepolia faucet](https://cloud.google.com/application/web3/faucet/ethereum/sepolia).
4. In MetaMask, open that account's details and copy its private key. Then deploy from the `contracts` folder. The key stays in the terminal and is never saved in a file.

   ```bash
   cd UronexaFinal/contracts
   npm install
   set DEPLOYER_KEY=your_private_key           # Windows, Command Prompt
   # $env:DEPLOYER_KEY="your_private_key"      # Windows, PowerShell
   # export DEPLOYER_KEY="your_private_key"    # Mac and Linux
   npm run deploy:sepolia
   ```

5. It prints `UronexaLedger is at 0x...`. Copy this address. You can look it up on [sepolia.etherscan.io](https://sepolia.etherscan.io).
6. Close the terminal, so the key is gone.

It uses the free public Sepolia link `https://ethereum-sepolia-rpc.publicnode.com`. To use your own (for example from Alchemy), set `SEPOLIA_RPC_URL` the same way.

### 2. Put the website on Vercel

1. Sign in at [vercel.com](https://vercel.com) with GitHub.
2. Choose **Add New → Project** and import **UronexaFinal**.
3. Set **Root Directory** to `SMARTurinalysis`. Vercel finds the Flask app in `app.py` by itself.
4. Open **Environment Variables** and add:

   | Name | Value |
   |---|---|
   | `CHAIN_ID` | `11155111` |
   | `RPC_URL` | `https://ethereum-sepolia-rpc.publicnode.com` |
   | `CONTRACT_ADDRESS` | the address from part 1 |
   | `GEMINI_API_KEY` | your key, only if you want the chat helper |

5. Press **Deploy**. After about two minutes you get a link like `https://uronexa.vercel.app`.

### 3. Use it online

1. Open the link, read a strip and press **Save on the blockchain**.
2. MetaMask asks to switch to **Sepolia**. Say yes, then press **Confirm**.
3. Each visitor needs a little free Sepolia test ETH from a faucet to save. Reading strips needs no wallet.
4. **Check a record** works online too. Every saved record can be seen on sepolia.etherscan.io.

When you push to GitHub, Vercel deploys the new version by itself. If you change `CONTRACT_ADDRESS`, press **Redeploy** in Vercel.

Notes:

- Without the variables, the website uses the local test network, so step 2 of [Run it](#run-it) still works on your computer.
- Free test ETH from the website and the backup save only exist on the local network. Online, MetaMask always signs.
- Big phone photos are made smaller in the browser before they are sent, because Vercel only takes uploads up to 4.5 MB.

## The code

```text
SMARTurinalysis/            the app (Flask, OpenCV, plain JavaScript, Three.js)
├── app.py                  pages and API
├── strip_reader.py         finds the strip and reads the colours
├── chart.py                colour charts, matching and score
├── care.py                 what every pad means, and the plan
├── samples/                seven real strip photos
├── templates/, public/static/  home page and reader, 3D views, fonts and pictures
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
