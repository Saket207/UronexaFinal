import { glide } from "./smooth.js"
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(k => k != null && k !== false)); return n }
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches
const CHAIN = JSON.parse(document.getElementById("chain").textContent), LOCAL = CHAIN.id === 31337
const NETS = { 31337: "Hardhat Local", 11155111: "Sepolia" }, NET = NETS[CHAIN.id] || `chain ${CHAIN.id}`, HEX = "0x" + CHAIN.id.toString(16)
const KEY = "uronexa.readings", ADDRESS = CHAIN.address, RPC = CHAIN.rpc
const ABI = ["function mintRecord(uint256 _riskScore, string _ipfsHash)", "function getHistory(address) view returns (tuple(uint256 riskScore,string ipfsHash,uint256 timestamp)[])"]
const STAGES = ["#c9582f", "#d79b2b", "#4a9c8e", "#12392b"], BAND = s => s <= 10 ? "#3f8f60" : s <= 30 ? "#b98410" : s <= 60 ? "#d0652a" : "#b8324c"
let now = null, photo = null, picture = null, talk = [], answers = new Set(), focus = null, graph = "one"
const load = () => { try { return (JSON.parse(localStorage.getItem(KEY)) || []).filter(r => r.pads?.[0]?.scale) } catch { return [] } }
const store = list => { try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 40))) } catch { } $("#n-hist").textContent = list.length || "" }
const when = t => new Date(t).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })
const amount = v => /^(0|found)$/.test(v) ? "" : v

// 3D views start when their page is opened. If WebGL is missing, the page works without them.
const views = {}
async function view(name, file, make) { if (name in views) return views[name]; views[name] = import(file).then(m => make(m)).catch(e => { console.warn("3D is off:", name, e); return null }); return views[name] }
const phone = () => view("phone", "./phone3d.js", m => m.phoneView($("#phone")))
const body = () => view("body", "./body3d.js", m => { const b = m.bodyView($("#body-canvas"), $("#body")); b.onpick = organ => { const p = now.pads.filter(x => x.info.organ === organ); pick(now.pads.indexOf(p.find(x => !x.normal) || p[0])) }; return b })
const pads3d = () => view("pads", "./graphs3d.js", m => m.padGraph($("#pads3d"), $("#graph .labs"), $("#graph .tip")))
const hist3d = () => view("hist", "./graphs3d.js", m => m.padGraph($("#hist3d"), $("[data-page=history] .labs"), $("[data-page=history] .tip")))
const tower = () => view("tower", "./graphs3d.js", m => m.scoreTower($("#tower"), $(".tower .labs")))

const seen = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && (e.target.classList.add("seen"), seen.unobserve(e.target))), { threshold: 0.12 })
const rise = (...n) => n.forEach(x => { x.classList.add("up2"); seen.observe(x) })

// ---------- pages
const TITLES = { read: "Read a strip", result: "Result", history: "History", check: "Check a record" }
let at = null
function go(page) {
  if (!TITLES[page]) page = "read"
  if (document.startViewTransition && !calm && at && at !== page) { at = page; const v = document.startViewTransition(() => swap(page)); v.finished.catch(() => { }); v.ready.catch(() => { }); return v.updateCallbackDone.catch(() => { }) }
  at = page; swap(page)
}
function swap(page) {
  $$("[data-page]").forEach(s => s.classList.toggle("hide", s.dataset.page !== page))
  $$(".bar nav button").forEach(b => b.dataset.go === page ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"))
  document.title = TITLES[page] + " | Uronexa"; history.replaceState(null, "", "#" + page); speechSynthesis?.cancel(); glide(0, true)
  if (page === "read") phone(); if (page === "result") drawResult(); if (page === "history") drawHistory()
}
$$("[data-go]").forEach(b => b.addEventListener("click", () => go(b.dataset.go)))
$$('a[href^="#"]').forEach(a => a.addEventListener("click", e => { e.preventDefault(); glide($(a.getAttribute("href"))) }))

// ---------- reading a photo
// big phone photos are made smaller first (the reader works at 1100 pixels anyway; hosts limit uploads)
async function shrink(file) {
  if (file.size < 2.5e6 || !window.createImageBitmap) return file
  try {
    const im = await createImageBitmap(file), k = Math.min(1, 2000 / Math.max(im.width, im.height)), c = document.createElement("canvas")
    c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height)
    const b = await new Promise(r => c.toBlob(r, "image/jpeg", 0.93)); return b ? new File([b], "photo.jpg", { type: "image/jpeg" }) : file
  } catch { return file }
}
async function analyze(file) {
  const form = new FormData(); form.append("image", await shrink(file))
  const r = await fetch("/analyze", { method: "POST", body: form }), d = await r.json().catch(() => ({ error: "The server had a problem. Please try again." }))
  if (!r.ok) throw new Error(d.error); return d
}
async function read(file) {
  go("read"); $(".err").classList.add("hide"); document.body.classList.add("reading"); $("#read-title").textContent = "Looking for the ten pads."; $("#read-text").textContent = "This takes about two seconds."
  const p = await phone(), small = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => null)
  if (p) { p.photo(small); p.busy = true }
  try {
    const [d] = await Promise.all([analyze(file), new Promise(r => setTimeout(r, calm ? 0 : 1400))])
    if (photo) URL.revokeObjectURL(photo); photo = URL.createObjectURL(file); picture = small; talk = []; $(".msgs").replaceChildren(); answers.clear(); $$(".chips button").forEach(b => b.setAttribute("aria-pressed", false))
    now = { ...d, time: Date.now(), id: crypto.randomUUID?.() || String(Date.now()) }; focus = null; graph = "one"
    store([{ ...now }, ...load()]); go("result")
  } catch (e) { $(".err").textContent = e.message === "Failed to fetch" ? "The server is not answering. Is python app.py still running?" : e.message; $(".err").classList.remove("hide") }
  finally { document.body.classList.remove("reading"); $("#read-title").textContent = "Lay the strip flat and take a photo."; $("#read-text").textContent = "Any angle is fine. Keep all ten pads and a bit of the white handle in the photo."; if (p) { p.busy = false; p.photo(null) } $("#file").value = $("#cam").value = "" }
}
for (const id of ["#file", "#cam"]) $(id).addEventListener("change", e => e.target.files[0] && read(e.target.files[0]))
$("#pick").onclick = () => $("#file").click(); $("#shoot").onclick = () => $("#cam").click()
let drags = 0
addEventListener("dragenter", e => { if (e.dataTransfer?.types.includes("Files")) { drags++; document.body.classList.add("over") } })
addEventListener("dragleave", () => { if (--drags <= 0) { drags = 0; document.body.classList.remove("over") } })
addEventListener("dragover", e => e.preventDefault())
addEventListener("drop", e => { e.preventDefault(); drags = 0; document.body.classList.remove("over"); if (e.dataTransfer.files[0]) read(e.dataTransfer.files[0]) })
$$(".rack button").forEach(b => b.onclick = async () => read(new File([await (await fetch(b.dataset.src)).blob()], "sample.jpeg", { type: "image/jpeg" })))

// ---------- result
function headline(d) {
  const bad = d.pads.filter(p => !p.normal && p.points).map(p => p.name.toLowerCase())
  if (!bad.length) return ["All clear.", "No pad that counts is outside the normal range."]
  const list = bad.length === 1 ? bad[0] : bad.slice(0, -1).join(", ") + " and " + bad.at(-1), first = list[0].toUpperCase() + list.slice(1)
  return bad.length === 1 ? [`${first} is not normal.`, "The other pads that count are in the normal range."] : [`${bad.length} pads are not normal.`, `${first}.`]
}
function count(node, to) { if (calm) { node.textContent = to; return } const t0 = performance.now(), f = t => { const k = Math.min(1, (t - t0) / 1300); node.textContent = Math.round(to * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(f) }; requestAnimationFrame(f) }
const draw = { id: null }
// the pad itself, cut out of the photo. Without a photo (opened from the history): its measured colour.
function crop(p, W, H) {
  const c = el("canvas", { width: W, height: H }), g = c.getContext("2d"); g.fillStyle = p.color; g.fillRect(0, 0, W, H); if (!picture) return c
  // turn the photo so that the pad is straight, then keep only its middle
  const k = picture.width / now.size[0], [a, b, , d] = p.box, len = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1])
  const cx = (b[0] + d[0]) / 2, cy = (b[1] + d[1]) / 2, zoom = Math.max(W / len(a, b), H / len(a, d)) / 0.74 / k
  g.imageSmoothingQuality = "high"; g.translate(W / 2, H / 2); g.scale(zoom, zoom); g.rotate(-Math.atan2(b[1] - a[1], b[0] - a[0])); g.translate(-cx * k, -cy * k); g.drawImage(picture, 0, 0); return c
}
function drawResult() {
  $("#none").classList.toggle("hide", !!now); $("#have").classList.toggle("hide", !now); if (!now) return
  const d = now
  const [h, w] = headline(d); $("#verdict h1").textContent = h; $("#verdict .why").textContent = w; count($(".num b"), d.score)
  $(".reel").replaceChildren(...d.pads.map((p, i) => { return el("button", { type: "button", className: p.normal ? "" : "bad", onclick: () => pick(focus === i ? null : i) }, crop(p, 104, 84), el("div", {}, el("b", { textContent: p.name }), el("span", { textContent: p.result }))) }))
  pick(focus, true)
  // photo
  const fr = $(".fr"); $(".shot").classList.toggle("hide", !photo); $(".photo").style.gridTemplateColumns = photo ? "" : "1fr"
  if (photo) {
    $("img", fr).src = photo; const svg = $("svg", fr); svg.setAttribute("viewBox", `0 0 ${d.size[0]} ${d.size[1]}`)
    svg.replaceChildren(...d.pads.map((p, i) => { const g = document.createElementNS("http://www.w3.org/2000/svg", "polygon"); g.setAttribute("points", p.box.map(q => q.join()).join(" ")); g.setAttribute("pathLength", 1); g.style.setProperty("--i", i); if (!p.normal) g.classList.add("bad"); g.onmouseenter = () => light(i); g.onmouseleave = () => light(-1); return g }))
    fr.classList.remove("go"); new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { fr.classList.add("go"); o.disconnect() } }, { threshold: 0.35 }).observe(fr)
  }
  $(".q").replaceChildren(el("span", {}, el("b", { textContent: d.quality.good ? "Good photo. " : "Photo could be better. " }), `The strip was turned by ${Math.abs(Math.round(d.angle))}°, and it is a ${d.layout.match(/\((.*)\)/)[1]}.`), ...d.quality.notes.map(n => el("span", { textContent: n })))
  const doubt = d.pads.filter(p => p.match !== "clear").length
  $("#lead").textContent = `${photo ? "On the left is your pad from the photo. The thin bar under it is the same pad after the light was corrected, and that is the colour we compare." : "On the left is the colour of your pad."} The frame marks the step that fits best. Each pad was read ${d.pads[0].tries + 1} times at slightly different spots and brightness. ${doubt ? `${doubt} ${doubt === 1 ? "is a close call" : "are close calls"}, so look at ${doubt === 1 ? "it" : "them"} yourself.` : "All pads are clear."}`
  $(".scales ol").replaceChildren(...d.pads.map((p, i) => {
    const fix = el("i", { title: "After the light was corrected" }); fix.style.background = p.color; const c = el("div", { className: "two" }, crop(p, 148, 84), fix)
    const n = p.scale.length, frame = el("em"); frame.style.width = `calc(${100 / n}% + 8px)`; frame.style.left = `-4px`
    const lv = el("div", { className: "lv" }, ...p.scale.map((l, k) => { const s = el("i", { className: k === p.level ? "me" : "", title: `${l[1]} ${amount(l[2])}` }, el("span", { textContent: p.points ? l[1] : l[2] })); s.style.background = l[0]; return s }), frame)
    new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { setTimeout(() => { frame.style.left = `calc(${p.level * 100 / n}% - 4px)` }, 120 + i * 40); o.disconnect() } }, { threshold: 0.6 }).observe(lv)
    const part = p.agree / p.tries, sure = el("div", { className: "sure" + (p.match === "clear" ? "" : " c") }, el("u"), el("span", { textContent: p.match === "clear" ? `${p.agree} of ${p.tries} agree` : `Close call, ${p.agree} of ${p.tries} agree` })); sure.style.setProperty("--w", part * 100 + "%")
    const li = el("li", { className: p.normal ? "" : "bad" }, c, el("div", {}, el("b", { textContent: p.name }), el("p", { className: "r", textContent: [p.result, amount(p.value)].filter(Boolean).join(", ") }), el("p", { className: "say", textContent: p.normal ? p.info.short + "." : p.info.high })), lv, sure); li.onmouseenter = () => light(i); li.onmouseleave = () => light(-1); return li
  }))
  drawGraph(); tower().then(t => {
    t?.set(d.reasons, d.score)
    $(".reasons").replaceChildren(...(d.reasons.length ? d.reasons.map(r => { const n = el("li", {}, el("b", { textContent: "+" + r.points }), el("div", {}, el("h4", { textContent: r.name }), el("p", { textContent: r.text + (r.close_call ? " This pad was a close call." : "") }))); n.style.setProperty("--c", t?.color[r.area] || "#4fb3a5"); return n }) : [el("li", {}, el("b", { textContent: "0" }), el("div", {}, el("h4", { textContent: "No points" }), el("p", { textContent: "All pads that count are in the normal range." })))]))
  })
  drawCare(d.plan); pattern($("#fp"), d.fingerprint); $(".keep figcaption").textContent = d.fingerprint; $(".out2").textContent = ""
  $("#seal").textContent = d.tx ? "Show the saved record" : "Save on the blockchain"
  if (draw.id !== d.id) { draw.id = d.id; rise(...$$(".scales li"), $(".gh"), ...$$(".points>div"), $(".care .left"), ...$$(".keep>.wide>*")) }
}
function light(i) { $$(".scales li").forEach((r, k) => r.classList.toggle("on", k === i)); $$(".fr polygon").forEach((r, k) => r.classList.toggle("on", k === i)) }
function pick(i, quiet) {
  focus = i == null || i < 0 ? null : i; const p = now.pads[focus]
  $$(".reel button").forEach((b, k) => { b.classList.toggle("on", k === focus); b.setAttribute("aria-pressed", k === focus) })
  $("#verdict").classList.toggle("hide", !!p); const box = $("#detail"); box.classList.toggle("hide", !p)
  if (p) {
    $("h2", box).textContent = p.name; const r = $(".res", box); r.textContent = [p.result, amount(p.value), p.match === "clear" ? "" : "close call"].filter(Boolean).join(", "); r.classList.toggle("bad", !p.normal)
    for (const k of ["what", "high", "fool"]) $("." + k, box).textContent = p.info[k]
    const a = $(".src", box); a.textContent = "Source: " + p.info.source[0]; a.href = p.info.source[1]; if (!quiet) { box.style.animation = "none"; box.offsetWidth; box.style.animation = "" }
  }
  body().then(b => b?.set({ pads: now.pads, focus: p ? p.info.organ : null }))
}
$(".back").onclick = () => pick(null)
function drawGraph() {
  $$(".switch button").forEach(b => b.setAttribute("aria-pressed", b.dataset.g === graph))
  $("#g-title").textContent = graph === "one" ? "Your strip as ten towers." : "All your readings, one behind the other."
  $("#g-text").textContent = graph === "one" ? "Each tower is the colour chart of one pad. The white card on top holds your own pad, next to the step it matched. Pale blocks above it were not reached. Drag to turn it, or point at a block to read it." : "The front row is the newest. A flat tile is normal. A tall block is further away from normal."
  pads3d().then(g => g && (graph === "one" ? g.one(now.pads) : g.all([now, ...load().filter(r => r.id !== now.id && r.family === now.family)])))
}
$$(".switch button").forEach(b => b.onclick = () => { graph = b.dataset.g; drawGraph() })

// ---------- care plan
function drawCare(c) {
  now.plan = c; const box = $("#care"); $("h2", box).textContent = c.title + "."; $(".t", box).textContent = [...c.why, c.text].join(" ")
  const done = new Set(now.done || [])
  $(".path").replaceChildren(...c.steps.map((s, i) => { const n = el("section", {}, el("h3", { textContent: s.when }), ...s.items.map(t => { const tick = el("input", { type: "checkbox", checked: done.has(t.text) }); tick.onchange = () => { tick.checked ? done.add(t.text) : done.delete(t.text); now.done = [...done]; store(load().map(r => r.id === now.id ? { ...r, done: now.done } : r)) }; return el("label", {}, tick, el("div", {}, el("b", { textContent: t.text }), el("span", { textContent: t.why }), t.url && el("a", { href: t.url, target: "_blank", rel: "noopener", textContent: t.source }))) })); n.style.setProperty("--c", STAGES[i]); return n }))
  $(".now ul").replaceChildren(...c.signs.map(t => el("li", { textContent: t })))
  $(".tests").replaceChildren(...(c.tests.length ? c.tests.map(t => el("li", {}, el("b", { textContent: t.text }), el("span", { textContent: t.why }))) : [el("li", { textContent: "None because of this strip." })]))
  $(".asks").replaceChildren(...c.ask.map(t => el("li", { textContent: t }))); paper()
}
$$(".chips button").forEach(b => b.onclick = async () => {
  const k = b.dataset.q; answers.has(k) ? answers.delete(k) : answers.add(k); b.setAttribute("aria-pressed", answers.has(k))
  const r = await fetch("/plan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pads: now.pads.map(({ name, level, normal, value, match }) => ({ name, level, normal, value, match })), answers: [...answers] }) }).catch(() => null)
  if (r?.ok) drawCare(await r.json())
})
function paper() {
  const d = now, li = a => el("ul", {}, ...a.map(t => el("li", { textContent: t })))
  $("#paper").replaceChildren(el("div", { className: "g" }, el("div", {}, el("h1", { textContent: "Urine strip report" }), el("p", { textContent: `${when(d.time)}. ${d.layout}. Score ${d.score} of 100: ${d.band}.` }), el("h2", { textContent: "Ten pads" }),
    el("table", {}, el("tr", {}, ...["Pad", "Photo / chart", "Result", "Amount", "Reading"].map(t => el("th", { textContent: t }))), ...d.pads.map(p => { const a = el("i"), b = el("i"); a.style.background = p.color; b.style.background = p.chart_color; return el("tr", {}, el("td", { textContent: p.name }), el("td", {}, a, b), el("td", { textContent: p.result, className: p.normal ? "" : "bad" }), el("td", { textContent: amount(p.value) }), el("td", { textContent: `${p.match === "clear" ? "clear" : "close call"}, ${p.agree} of ${p.tries}` })) }))), photo && el("img", { src: photo, alt: "" })),
  el("h2", { textContent: "Next steps: " + d.plan.title }), el("div", { className: "c2" }, ...d.plan.steps.slice(0, 3).map(s => el("div", {}, el("b", { textContent: s.when }), li(s.items.map(i => i.text)))), el("div", {}, el("b", { textContent: "Questions to ask" }), li(d.plan.ask))),
  el("h2", { textContent: "Please note" }), el("p", { textContent: "Uronexa is a student project and not a medical device. It reads colours from a photo with fixed rules. It was not checked against a laboratory." }), el("p", { className: "mono", textContent: "Fingerprint " + d.fingerprint }))
}
$("#print").onclick = () => print()
const words = d => `${headline(d).join(" ")} Your score is ${d.score} out of 100. ${d.reasons.map(r => r.text).join(" ")} ${d.plan.title}. ${d.plan.steps[0].items.map(i => i.text).join(" ")} This is not a diagnosis.`
$("#speak").onclick = e => { if (speechSynthesis.speaking) { speechSynthesis.cancel(); return } const u = new SpeechSynthesisUtterance(words(now)); u.lang = "en"; u.rate = 0.96; u.onstart = () => e.target.textContent = "Stop"; u.onend = u.onerror = () => e.target.textContent = "Listen"; speechSynthesis.speak(u) }

// ---------- second photo
$("#again").addEventListener("change", async e => {
  const f = e.target.files[0], o = $(".out2"); if (!f) return; o.textContent = "Reading the second photo…"
  try {
    const d = await analyze(f); if (d.family !== now.family) { o.textContent = "This is another type of strip, so the two can't be compared."; return }
    const other = now.pads.filter((p, i) => p.level !== d.pads[i].level), same = 10 - other.length
    o.textContent = `${same} of 10 pads have the same result. ` + (other.length ? "Different: " + other.map(p => `${p.name} (${p.result.toLowerCase()}, then ${d.pads[p.pad - 1].result.toLowerCase()})`).join(", ") + "." : "The two photos agree.")
  } catch (x) { o.textContent = x.message } e.target.value = ""
})

// ---------- fingerprint pattern: 64 characters become 64 coloured squares
const INKS = ["#f0e2c8", "#e6cbae", "#d5c3a8", "#dcb35c", "#dfa72e", "#c8cd9a", "#b4cb98", "#b3c282", "#cfe08a", "#4fb3a5", "#7fc4b8", "#2e7d78", "#e98c50", "#f5a069", "#c9506a", "#8a5a7a"]
const pattern = (box, hash) => { box.classList.remove("empty"); box.replaceChildren(...[...hash].map((c, i) => { const s = el("i"); s.style.background = INKS[parseInt(c, 16)]; s.style.setProperty("--i", i); return s })) }
const blank = box => { box.classList.add("empty"); box.replaceChildren() }

// ---------- blockchain
let account = null
const dlg = $("dialog")
function tell(title, text, extra) { $("h2", dlg).textContent = title; $("#dt").textContent = text; $("#dx").replaceChildren(...(extra || [])); if (!dlg.open) dlg.showModal() }
$("#close").onclick = () => dlg.close()
async function connect() {
  if (!window.ethereum) { tell("MetaMask is needed", "Saving a record needs the free MetaMask browser extension and the local test network. The README shows how to start both. Reading strips works without it."); return null }
  try { const [a] = await ethereum.request({ method: "eth_requestAccounts" }); account = a; $("#wallet").textContent = a.slice(0, 6) + "…" + a.slice(-4); $("#wallet").classList.add("on"); return a }
  catch { tell("Not connected", "You closed the wallet window, so nothing happened."); return null }
}
$("#wallet").onclick = connect
$("#seal").onclick = async e => {
  const b = e.currentTarget; if (now.tx) return sealed(now.tx); if (!account && !await connect()) return
  b.disabled = true; b.textContent = "Waiting for your wallet…"
  try {
    try { await ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: HEX }] }) }
    catch (x) { if (x.code !== 4902) throw x; await ethereum.request({ method: "wallet_addEthereumChain", params: [{ chainId: HEX, chainName: NET, rpcUrls: [RPC], nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 } }] }) }
    const p = new ethers.BrowserProvider(ethereum); p.pollingInterval = 400
    if (!ADDRESS || await p.getCode(ADDRESS) === "0x") throw new Error("NO_CONTRACT")
    // a new account has no test ETH. The local test network can give it some, for free.
    if (LOCAL && await p.getBalance(account) < 10n ** 16n) await fetch(RPC, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "hardhat_setBalance", params: [account, "0x56BC75E2D63100000"] }) })
    let hash, note = ""
    try { hash = (await (await new ethers.Contract(ADDRESS, ABI, await p.getSigner()).mintRecord(now.score * 100, "sha256:" + now.fingerprint)).wait()).hash }
    catch (x) {
      if (refused(x) || !LOCAL) throw x
      // MetaMask sometimes fails inside itself on a local test network (old saved data).
      // The local network can then save the record for the same address directly.
      console.warn("wallet failed, saving through the local network", x); hash = await direct(); note = "MetaMask could not send it, so the local test network saved it for your wallet address instead. It will not show in MetaMask's activity list. To sign it in MetaMask, open MetaMask, Settings, Advanced, press Clear activity tab data, and save a new reading."
    }
    now.tx = hash; store(load().map(r => r.id === now.id ? { ...r, tx: now.tx } : r)); sealed(now.tx); if (note) $("#dt").textContent = note
  } catch (x) { console.warn("save failed", x); tell("It was not saved", reason(x), [el("p", { className: "mono", textContent: (x.error?.data?.message || x.error?.message || x.info?.error?.message || x.shortMessage || x.message || "").slice(0, 240) })]) }
  finally { b.disabled = false; b.textContent = now.tx ? "Show the saved record" : "Save on the blockchain" }
}
const refused = x => x.code === "ACTION_REJECTED" || x.code === 4001 || /user (rejected|denied)/i.test(x.message || "")
async function chain(method, params) {
  const j = await (await fetch(RPC, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) })).json()
  if (j.error) throw new Error(j.error.message); return j.result
}
async function direct() {
  const data = new ethers.Interface(ABI).encodeFunctionData("mintRecord", [now.score * 100, "sha256:" + now.fingerprint])
  await chain("hardhat_impersonateAccount", [account])
  try {
    const hash = await chain("eth_sendTransaction", [{ from: account, to: ADDRESS, data }])
    for (let i = 0; i < 50 && !await chain("eth_getTransactionReceipt", [hash]); i++) await new Promise(r => setTimeout(r, 200))
    return hash
  } finally { await chain("hardhat_stopImpersonatingAccount", [account]).catch(() => {}) }
}
function reason(x) {
  const t = `${x.message} ${x.info?.error?.message || ""} ${x.error?.message || ""}`.toLowerCase()
  if (x.message === "NO_CONTRACT") return "The contract is not on this network yet. Run the deploy step from the README and try again."
  if (x.code === "ACTION_REJECTED" || x.code === 4001 || t.includes("user rejected") || t.includes("user denied")) return "You said no in the wallet, so nothing was saved."
  if (t.includes("insufficient funds")) return LOCAL ? "This wallet account has no test ETH. Import one of the test accounts from the Hardhat terminal, or reload the page and try again." : `This wallet account has no test ETH on ${NET}. Get some free from a ${NET} faucet and try again.`
  if (t.includes("nonce")) return "MetaMask remembers an older test network. In MetaMask, open Settings, Advanced, and press Clear activity tab data. Then try again."
  if (t.includes("chain") || t.includes("network")) return `MetaMask is on another network. Choose the network ${NET} (chain ${CHAIN.id}) in MetaMask and try again.`
  if (t.includes("failed to fetch") || t.includes("econnrefused") || t.includes("timeout")) return "The local test network did not answer. Start it with the steps in the README and try again."
  return "The wallet stopped the save. The reason from the wallet is below."
}
function sealed(hash) {
  const q = qrcode(0, "M"); q.addData(hash); q.make(); const box = el("div", { className: "qr" }); box.innerHTML = q.createSvgTag({ scalable: true, margin: 0 })
  tell("The record is locked", "Give this number and the report file to your doctor. They can compare both on the page Check a record.", [box, el("p", { className: "mono", textContent: hash }), el("div", { className: "row" }, el("button", { className: "btn line", type: "button", textContent: "Copy number", onclick: e => navigator.clipboard.writeText(hash).then(() => e.target.textContent = "Copied") }), el("button", { className: "btn line", type: "button", textContent: "Report file", onclick: () => $("#file-save").click() }))])
}
$("#file-save").onclick = () => { const a = el("a", { href: URL.createObjectURL(new Blob([JSON.stringify(now.report, null, 1)], { type: "application/json" })), download: `uronexa-report-${new Date(now.time).toISOString().slice(0, 10)}.json` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000) }
let chainFp = null, fileFp = null
function compare() {
  const o = $("#cmp"); if (!fileFp) return; o.className = "out"
  if (!chainFp) { o.textContent = "File read. Now find the record to compare them."; return }
  const same = chainFp === fileFp; o.classList.add(same ? "good" : "no"); o.replaceChildren(el("b", { textContent: same ? "They match. This file was not changed." : "They do not match." }), el("span", { textContent: same ? "Both patterns are the same." : "The file was changed, or it belongs to another record." }))
}
$("#find").addEventListener("submit", async e => {
  e.preventDefault(); const h = $("#tx").value.trim(), o = $("#rec"); o.className = "out"; chainFp = null; blank($("#fp-a"))
  if (!/^0x[0-9a-fA-F]{64}$/.test(h)) { o.classList.add("no"); o.textContent = "A transaction number starts with 0x and has 66 characters."; return }
  o.textContent = "Looking…"
  try {
    const net = await fetch(RPC, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getTransactionByHash", params: [h] }) }), tx = (await net.json()).result
    if (!tx || tx.to?.toLowerCase() !== ADDRESS.toLowerCase()) throw new Error("none")
    const a = new ethers.Interface(ABI).parseTransaction({ data: tx.input }).args, b = await new ethers.JsonRpcProvider(RPC).getBlock(Number(tx.blockNumber))
    chainFp = a[1].replace(/^sha256:/, ""); o.classList.add("good"); o.replaceChildren(el("b", { textContent: `Found in block ${Number(tx.blockNumber)}` }), el("span", { textContent: `Score ${Number(a[0]) / 100} of 100, saved ${when(b.timestamp * 1000)}` })); if (/^[0-9a-f]{64}$/.test(chainFp)) pattern($("#fp-a"), chainFp); compare()
  } catch (x) { o.classList.add("no"); o.textContent = x.message === "none" ? "There is no Uronexa record with this number on the local network." : "The local test network is not running. Start it with the steps in the README." }
})
$("#rep").addEventListener("change", async e => {
  const f = e.target.files[0]; if (!f) return
  try { const r = await fetch("/fingerprint", { method: "POST", headers: { "Content-Type": "application/json" }, body: await f.text() }), d = await r.json(); if (!r.ok) throw 0; fileFp = d.fingerprint; pattern($("#fp-b"), fileFp); compare() }
  catch { fileFp = null; blank($("#fp-b")); const o = $("#cmp"); o.className = "out no"; o.textContent = "This is not a Uronexa report file." }
})

// ---------- history
function drawHistory() {
  const list = load(); $("#hnone").classList.toggle("hide", !!list.length); $("#hhave").classList.toggle("hide", !list.length); if (!list.length) return
  const same = list.filter(r => r.family === list[0].family), [a, b] = same
  $("#trend").textContent = b ? `Your newest score is ${a.score}. The one before was ${b.score}. ` + (() => { const c = a.pads.filter((p, i) => p.level !== b.pads[i].level).map(p => p.name.toLowerCase()); return c.length ? `Changed since then: ${c.join(", ")}.` : "No pad changed." })() : "One reading so far. With a second one you can see what changes."
  hist3d().then(g => g?.all(same))
  $(".log").replaceChildren(...list.map(r => { const s = el("span", { className: "s", textContent: r.score }); s.style.color = BAND(r.score); return el("li", {}, s, el("div", {}, el("h3", { textContent: headline(r).join(" ") }), el("p", { textContent: when(r.time) + (r.tx ? ". Locked on the blockchain" : "") })), el("span", { className: "mini" }, ...r.pads.map(p => { const i = el("i", { title: `${p.name}: ${p.result}` }); i.style.background = p.color; return i })), el("div", {}, el("button", { textContent: "Open", onclick: () => { if (now?.id !== r.id) { now = r; photo = picture = null; talk = []; focus = null; graph = "one"; answers.clear(); $$(".chips button").forEach(b => b.setAttribute("aria-pressed", false)) } go("result") } }), el("button", { textContent: "Delete", onclick: () => { if (confirm("Delete this reading from this browser?")) { store(load().filter(x => x.id !== r.id)); if (now?.id === r.id) now = null; drawHistory() } } }))) }))
}

// ---------- chat helper (optional, needs a Gemini key on the server)
const chat = $(".chat"), say = (t, me) => { const p = el("p", { textContent: t, className: me ? "me" : "" }); $(".msgs").append(p); p.scrollIntoView({ block: "nearest" }); return p }
$("#ask").onclick = () => { chat.classList.remove("hide"); if (!$(".msgs").children.length) say("Hello! Ask me about your result, for example: what does protein mean?"); $("#q").focus() }
$("#cx").onclick = () => chat.classList.add("hide")
$(".chat form").addEventListener("submit", async e => {
  e.preventDefault(); const m = $("#q").value.trim(); if (!m) return; $("#q").value = ""; say(m, true); const p = say("Thinking…")
  try { const r = await fetch("/copilot", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: m, score: now.score, biomarkers: now.report.pads, history: talk }) }), d = await r.json(); p.textContent = d.reply || d.error; if (d.reply) talk.push({ role: "user", text: m }, { role: "model", text: d.reply }) } catch { p.textContent = "The chat helper could not answer. Please try again." }
})
// load the other 3D views while the page is quiet, so nothing has to wait later
const idle = window.requestIdleCallback || (f => setTimeout(f, 800))
idle(() => { body(); idle(() => { pads3d(); idle(() => tower()) }) }, { timeout: 4000 })
store(load()); addEventListener("hashchange", () => go(location.hash.slice(1))); go(location.hash.slice(1) || "read")
