<div align="center">

<a href="https://cdn.jsdelivr.net/gh/Saket207/UronexaFinal@main/docs/demo.mp4"><img src="docs/images/banner.webp" alt="Uronexa: scan a test strip, keep the result safe. The result page shows a risk score of 100." width="100%"></a>

<br><br>

![Python](https://img.shields.io/badge/Python-3.9%2B-1d4ed8?style=for-the-badge&labelColor=0b1526&logo=python&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-server-1d4ed8?style=for-the-badge&labelColor=0b1526&logo=flask&logoColor=white)
![OpenCV](https://img.shields.io/badge/OpenCV-image%20reading-1d4ed8?style=for-the-badge&labelColor=0b1526&logo=opencv&logoColor=white)
![Solidity](https://img.shields.io/badge/Solidity-0.8.19-0e7490?style=for-the-badge&labelColor=0b1526&logo=solidity&logoColor=white)

**[Watch the demo](#-demo-video)** &nbsp;·&nbsp; **[See the screens](#-every-screen-explained)** &nbsp;·&nbsp; **[Run it yourself](#-run-it-on-your-computer)** &nbsp;·&nbsp; **[Known limits](#-known-limits)**

</div>

<br>

**Uronexa reads a urine test strip from a photo and keeps the result safe on a blockchain.** You upload a picture of the strip. The app finds its ten color pads, compares every color with a reference chart, and explains the result in words. Then you can save the score on a local blockchain, where nobody can change it later.

> [!WARNING]
> **Uronexa is a student project, not a medical device.** It was not tested on patients or checked by doctors. Never use it to make a health decision. Always ask a real doctor.

<br>

## 📖 Contents

| Understand it | See it | Use it |
|---|---|---|
| [The problem](#-the-problem) | [Demo video](#-demo-video) | [Run it on your computer](#-run-it-on-your-computer) |
| [How it works](#-how-it-works) | [Every screen, explained](#-every-screen-explained) | [The API and the contract](#-the-api-and-the-contract) |
| [How the score is made](#-how-the-score-is-made) | [All features](#-all-features) | [Problems and answers](#-problems-and-answers) |
| [Architecture](#-architecture) | | [Known limits](#-known-limits) |

<br>

## 🧪 The problem

A urine test strip is cheap and fast. It has ten small pads, and each pad changes color for a different reason. But reading it is harder than it looks.

| The problem | What Uronexa does |
|---|---|
| Ten small colors are hard to compare by eye | Compares the numbers behind each color |
| Two people can read the same strip differently | The same photo always gives the same answer |
| The names on the strip are hard to understand | Explains each result in a short text |
| A paper result can be lost or changed | Saves the score on a blockchain |

<br>

## 🎬 Demo video

<div align="center">

<a href="https://cdn.jsdelivr.net/gh/Saket207/UronexaFinal@main/docs/demo.mp4"><img src="docs/images/demo-video.webp" alt="Play the Uronexa demo video" width="85%"></a>

*Click the picture to play the video. It is 1 minute 30 seconds long, with voice and captions. You can also [download it](docs/demo.mp4).*

</div>

<br>

## 🔧 How it works

```mermaid
flowchart LR
  A["📷 Photo of<br/>the strip"] --> B["🔎 OpenCV finds<br/>the ten pads"]
  B --> C["🎨 Each color is<br/>compared with a chart"]
  C --> D["🧮 Simple rules<br/>make a score"]
  D --> E["💬 The result<br/>in words"]
  E --> F["🔗 Saved on a<br/>blockchain"]
```

1. **You choose a photo** of a test strip.
2. **OpenCV finds the ten pads.** It looks for a pattern of ten equal boxes with equal gaps, and takes the color from the middle of each pad.
3. **Every color is compared with a reference chart.** The closest color gives the result, such as "Negative" or "Positive".
4. **Simple rules add up a score** from 0 to 100, and choose the right explanation.
5. **You can save the score** with a wallet. A small smart contract stores it on a local test blockchain.
6. **Later, a doctor can check it.** They paste the transaction number and see the same score.

<br>

## 📸 Every screen, explained

These pictures use one of the sample strips in this repository.

<table>
  <tr>
    <td width="50%" valign="top"><img src="docs/images/upload.webp" alt="Start page with a box for the photo"><br><b>1. Choose a photo</b><br>Drop a picture of a strip into the box, or click to choose a file.</td>
    <td width="50%" valign="top"><img src="docs/images/result.webp" alt="Result page with a score of 100 and labels for each pad"><br><b>2. See the result</b><br>The big number is the score. The labels around it are the ten pads. A red border means the result is not normal.</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="docs/images/pad.webp" alt="A window that explains the nitrite pad"><br><b>3. Click any pad</b><br>A small window shows the color that was found and says what this pad is for.</td>
    <td width="50%" valign="top"><img src="docs/images/advice.webp" alt="The result explained in words"><br><b>4. Read it in words</b><br>The result becomes a short text. The blue microphone button can read it aloud.</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="docs/images/saved.webp" alt="A window that says the score was saved on the blockchain"><br><b>5. Save it on a blockchain</b><br>Connect a wallet and press <b>Secure On Blockchain</b>. You get a transaction number and a block number.</td>
    <td width="50%" valign="top"><img src="docs/images/key.webp" alt="A QR code and a receipt with ten results"><br><b>6. Make a clinical key</b><br>One button makes a QR code and a receipt with all ten results.</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="docs/images/terminal.webp" alt="The terminal shows the score that was saved"><br><b>7. The doctor's terminal</b><br>Paste a transaction number. The app reads the record from the blockchain and shows the saved score.</td>
    <td width="50%" valign="top"><br><b>The ten pads</b><br>Leukocytes, nitrite, urobilinogen, protein, pH, blood, specific gravity, ketones, bilirubin and glucose.</td>
  </tr>
</table>

<br>

## ✅ All features

| Feature | What it does | How it works today |
|---|---|---|
| **Strip reading** | Finds ten pads and names each result | ✅ OpenCV on the server |
| **Score** | One number from 0 to 100 | ✅ Fixed rules, [listed below](#-how-the-score-is-made) |
| **Explanation** | The result in words | ✅ Ready sentences, chosen by the rules |
| **Read aloud** | Speaks the result. Press the button or the space bar | ✅ Built into the browser |
| **Save on a blockchain** | Stores the score for good | ✅ Real smart contract on a local test network |
| **Doctor's terminal** | Finds a record by its transaction number | ✅ Reads from the same network |
| **Clinical key** | QR code and receipt | 🟡 Works, but the picture is made by an outside website. [Read more](#-known-limits) |
| **Second website** (React) | Another design for saving and checking | 🟡 An experiment. It shows a fixed sample result |
| **AI chat helper** | Answers questions about the result with Google Gemini | 🟡 Needs your own Gemini key and the internet. The key stays on the server |

<br>

## 🧮 How the score is made

The score comes from **clear rules in [`app.py`](SMARTurinalysis/app.py)**, not from a trained AI model. So you can check every point.

| What the app finds | Points | What it can be a sign of |
|---|:---:|---|
| Nitrite is positive | +35 | Bacteria in the urine |
| Leukocytes above trace | +25 | Infection or inflammation |
| Blood above trace | +25 | Infection, stones or a kidney problem |
| Protein above trace | +20 | Kidney stress |
| Glucose above trace | +20 | High blood sugar |
| Ketones above trace | +15 | Fasting or diabetes |
| Bilirubin is found | +15 | A liver problem |
| Urobilinogen is not normal | +10 | A liver or blood problem |

The total stops at 100. In the demo, the app finds nitrite (35), protein (20), glucose (20), bilirubin (15) and urobilinogen (10). Together, that is exactly **100**.

The pH and the specific gravity are shown, but they don't change the score.

**Results for the five sample strips in this repository:** 35, 20, 35, 100 and 20.

<br>

## 🏗 Architecture

```mermaid
flowchart TB
  subgraph Browser["🖥️ Your browser"]
    Page["Website<br/>HTML, CSS, JavaScript"]
    Wallet["🦊 MetaMask"]
  end

  subgraph Flask["🐍 Flask server · port 5000"]
    Analyze["/analyze"]
    CV["🔎 OpenCV<br/>finds pads and colors"]
    Rules["🧮 Rules<br/>score and text"]
  end

  subgraph Chain["⛓️ Hardhat test network · port 8545"]
    Contract["UronexaLedger.sol"]
  end

  Page -->|photo| Analyze --> CV --> Rules -->|ten results and score| Page
  Page -->|save| Wallet --> Contract
  Page -->|check a record| Contract
```

| Tool | Job | Why this one |
|---|---|---|
| **Flask** | Server and main website | Small and easy to start |
| **OpenCV + NumPy** | Finds the pads and reads the colors | Fast, and needs no training data |
| **Solidity** | Smart contract | Saves a record that can't be edited |
| **Hardhat** | Local blockchain | Free test money and no real costs |
| **Ethers.js** | Talks to the blockchain | Works with MetaMask |
| **React + Vite** | Second website | For trying a new design |

### Folders

```text
UronexaFinal/
├── SMARTurinalysis/                 The main app
│   ├── app.py                       Server, strip reading and score
│   ├── templates/index.html         The page
│   ├── static/app.js                Buttons, wallet, voice and terminal
│   ├── static/style.css             Design
│   └── uploads/                     Sample strips you can try
├── uronexa-monorepo/apps/
│   ├── contracts/                   Smart contract and Hardhat
│   │   ├── contracts/UronexaLedger.sol
│   │   └── scripts/                 deploy.js and check_records.js
│   └── web/                         Second website (React)
└── docs/                            Pictures and the demo video
```

<br>

## 🚀 Run it on your computer

**You need:** [Python](https://www.python.org/downloads/) 3.9 or newer and [Git](https://git-scm.com). To save results on the blockchain, you also need [Node.js](https://nodejs.org) 18 or newer and the [MetaMask](https://metamask.io) browser extension.

### Part A: Read a strip

```bash
git clone https://github.com/Saket207/UronexaFinal.git
cd UronexaFinal/SMARTurinalysis
python -m venv venv
venv\Scripts\activate            # Windows
# source venv/bin/activate       # Mac and Linux
pip install -r requirements.txt
python app.py
```

Open **http://127.0.0.1:5000**, choose a strip from the `uploads` folder (for example `1772473417_Strip4.jpeg`) and press **Run Neural Analysis**. That's it!

**The AI chat helper is optional.** It needs a free key from [Google AI Studio](https://aistudio.google.com/apikey). Set it in the same terminal, then start `python app.py` again:

```bash
set GEMINI_API_KEY=your_key          # Windows, Command Prompt
# $env:GEMINI_API_KEY="your_key"     # Windows, PowerShell
# export GEMINI_API_KEY="your_key"   # Mac and Linux
```

The key stays on the server. Never put it in the code.

> [!TIP]
> You can stop here. Reading, scoring and the voice all work without a blockchain.

### Part B: Turn on the blockchain (optional)

**1. Start a local blockchain.** Open a second terminal:

```bash
cd UronexaFinal/uronexa-monorepo/apps/contracts
npm install
npx hardhat node
```

Keep this terminal open. It shows test accounts with test money.

**2. Put the contract on it.** Open a third terminal in the same folder:

```bash
npx hardhat run scripts/deploy.js --network localhost
```

It should print the address `0x5FbDB2315678afecb367f032d93F642f64180aa3`. The website expects this address.

**3. Set up MetaMask.** Add a network with these values:

| Field | Value |
|---|---|
| Network name | `Hardhat Local` |
| RPC URL | `http://127.0.0.1:8545` |
| Chain ID | `31337` |
| Currency | `ETH` |

Then choose **Import account** and paste one of the private keys from the Hardhat terminal.

> [!CAUTION]
> These test keys are public, and everybody has them. Never send real money to these accounts, and never use your real wallet here.

**4. Try it.** Analyze a strip, press **Connect Wallet**, then **Secure On Blockchain**. Copy the transaction number and paste it into the doctor's terminal (the icon next to the wallet button).

<details>
<summary><b>Part C: The second website, built with React (optional)</b></summary>

<br>

```bash
cd UronexaFinal/uronexa-monorepo
npm install
cd apps/web
npm run dev
```

Open **http://localhost:5173**. The AI chat helper here uses the server from Part A, so keep `python app.py` running.

</details>

<br>

## 🔌 The API and the contract

### Server

| Method and address | What it does |
|---|---|
| `GET /` | The website |
| `POST /analyze` | Send a photo in the field `image`. Returns the score, the text and the ten results |
| `POST /copilot` | Asks the AI chat helper a question. Needs `GEMINI_API_KEY` on the server |
| `GET /uploads/{file}` | Shows a photo that was uploaded |

### Smart contract

[`UronexaLedger.sol`](uronexa-monorepo/apps/contracts/contracts/UronexaLedger.sol) is very small:

| Function | What it does |
|---|---|
| `mintRecord(riskScore, ipfsHash)` | Adds a record to your own address, with the time |
| `getHistory(patient)` | Returns all records of one address |

There is no function to edit or delete a record.

<br>

## 🛟 Problems and answers

| Problem | What to do |
|---|---|
| "Connect Wallet" does nothing | Install MetaMask and reload the page |
| Saving fails after you restart Hardhat | The blockchain starts empty again. Run `deploy.js` again. In MetaMask, open the advanced settings and clear the activity data |
| The contract has a different address | Stop Hardhat, start it again, and deploy **first**, before any other transaction |
| No strip was found in the photo | Use a straight, bright photo with the whole strip on a plain background |
| The terminal finds nothing | The transaction must come from the same Hardhat session |

<br>

## ⚠️ Known limits

We want this page to be honest, so here is what you should know:

- **No medical testing.** Nobody has compared the results with a laboratory. Light, camera and strip brand can all change a color.
- **No neural network.** The button says "Neural Analysis", but the app uses OpenCV and fixed rules. No doctor checks the result.
- **The pictures and the video show an earlier version.** A few words on the result page are now more careful.
- **The blockchain is only on your computer.** When you stop Hardhat, the records are gone.
- **The IPFS link is a placeholder.** The photo and the report are not stored on IPFS.
- **The QR code is made by an outside website** (`api.qrserver.com`), so the result text is sent there. Don't use it with real patient data.
- **The AI chat helper sends the result to Google.** It can also be wrong, like every AI chat.
- **Anyone can read a blockchain.** A real version must not put health data there without strong protection.
- **The React website shows a fixed sample result** and is not connected to the strip reader yet.

### What we would do next

1. Test the colors against real laboratory results.
2. Correct the light in each photo with a color card.
3. Make the QR code inside the app, so no data leaves the computer.
4. Connect the React website to the strip reader.

<br>

<div align="center">

Made by **[Saket Kumar](https://github.com/Saket207)** and team

*Scan it. Understand it. Keep it safe.*

<sub>Demo video voice: <a href="https://elevenlabs.io">elevenlabs.io</a> (AI voice)</sub>

</div>
