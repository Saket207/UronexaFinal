import { makeScene, DRY, WET } from "./strip3d.js"
import { glide } from "./smooth.js"
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => { t = clamp(t); return t * t * (3 - 2 * t) }, mix = (a, b, t) => a + (b - a) * t
const part = (p, a, b) => ease((p - a) / (b - a))

addEventListener("scroll", () => $(".top").classList.toggle("on", scrollY > innerHeight * 0.72), { passive: true })
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("seen"); $$("[data-w]", e.target).forEach(i => i.style.width = i.dataset.w + "%") } }), { threshold: 0.2 })
$$(".up,.draw").forEach(e => io.observe(e))

const visible = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight }
let mx = 0, my = 0
addEventListener("pointermove", e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5 }, { passive: true })

// --- hero: one large strip, always moving a little
try {
  const s = makeScene($("#hero3d")), dry = DRY.map(c => new s.THREE.Color(c)), wet = WET.map(c => new s.THREE.Color(c))
  s.strip.scale.setScalar(1.18)
  const loop = t => {
    requestAnimationFrame(loop); if (!visible($("#hero3d"))) return
    const k = calm ? 0 : t / 1000
    s.strip.rotation.set(-0.12 + my * 0.22, -0.52 + Math.sin(k * 0.5) * 0.24 + mx * 0.5, -0.3)
    s.strip.position.set(innerWidth < 900 ? 1.15 : 0.2, Math.sin(k * 0.8) * 0.09 + scrollY * 0.0016, 0)
    s.pads.forEach((p, i) => p.material.color.copy(dry[i]).lerp(wet[i], (Math.sin(k * 0.7 - i * 0.42) + 1) / 2))
    $(".hero .pic").style.transform = `translate3d(0,${(scrollY * 0.12).toFixed(1)}px,0) scale(1.04)`
    s.draw()
  }
  requestAnimationFrame(loop)
} catch (e) { console.warn("3D is off", e) }

// --- the story: six chapters driven by the scroll position
const story = $(".story"), chaps = $$(".chap"), ticks = $$(".ticks i")
try {
  const s = makeScene($("#story3d")), T = s.THREE
  const dry = DRY.map(c => new T.Color(c)), wet = WET.map(c => new T.Color(c)), grey = new T.Color("#cfd3c8")
  // cup
  const cup = new T.Group()
  const glass = new T.Mesh(new T.CylinderGeometry(1.15, 0.95, 2.6, 56, 1, true), new T.MeshPhysicalMaterial({ color: "#f2fbf6", transparent: true, opacity: 0.3, roughness: 0.05, side: T.DoubleSide, clearcoat: 1 }))
  const rim = new T.Mesh(new T.TorusGeometry(1.15, 0.03, 12, 64), new T.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.1, transparent: true, opacity: 0.85 })); rim.rotation.x = Math.PI / 2; rim.position.y = 1.3
  const water = new T.Mesh(new T.CylinderGeometry(1.06, 0.93, 1.75, 56), new T.MeshPhysicalMaterial({ color: "#e3ad2c", transparent: true, opacity: 0.62, roughness: 0.2 })); water.position.y = -0.4
  glass.material.depthWrite = water.material.depthWrite = false; water.renderOrder = 1; glass.renderOrder = 2; rim.renderOrder = 3
  cup.add(water, glass, rim); s.scene.add(cup)
  // camera corners
  const frame = new T.Group(), line = new T.MeshBasicMaterial({ color: "#0c3a2b", transparent: true })
  for (const [x, y] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) {
    const a = new T.Mesh(new T.BoxGeometry(0.62, 0.05, 0.02), line), b = new T.Mesh(new T.BoxGeometry(0.05, 0.62, 0.02), line)
    a.position.set(x * 1.7 - x * 0.31, y * 3.1, 0); b.position.set(x * 1.7, y * 3.1 - y * 0.31, 0); frame.add(a, b)
  }
  s.scene.add(frame)
  // small boxes that lock on every pad
  const locks = s.pads.map(p => {
    const g = new T.LineSegments(new T.EdgesGeometry(new T.PlaneGeometry(0.56, 0.44)), new T.LineBasicMaterial({ color: "#a82f45", transparent: true }))
    g.position.copy(p.userData.home); g.position.z = 0.16; s.strip.add(g); return g
  })
  // colour chart next to every pad
  const steps = [["#f4e2cc", "#f3c4ac", "#eba091", "#d77070"], ["#ecddbe", "#deBE94", "#cda280", "#b0806e"], ["#dcc9ac", "#deaca0", "#cc828a", "#a44e6c"], ["#deac46", "#bcaa48", "#8e9648", "#607a48"], ["#e0ca70", "#cecc7c", "#b4c282", "#8eb28a"], ["#ebd5be", "#ecbeb8", "#eca8b4", "#dd8ba0"], ["#ded6be", "#ccbeb8", "#b29caa", "#927496"], ["#92d4c8", "#b6ce9e", "#a8b862", "#a69442"], ["#3e7074", "#7a966c", "#b0ba78", "#c8cc8e"], ["#eea270", "#dabe7e", "#b2b870", "#7ea274"]]
  const right = [0, 0, 0, 0, 2, 0, 0, 1, 3, 1]
  const chart = new T.Group(), sw = []
  steps.forEach((row, i) => row.forEach((c, j) => {
    const m = new T.Mesh(new T.PlaneGeometry(0.4, 0.34), new T.MeshBasicMaterial({ color: c, transparent: true, toneMapped: false })); m.position.set(1.15 + j * 0.5, s.TOP - i * s.GAP, 0.05)
    m.userData = { hit: right[i] === j, x: m.position.x, i, j }; chart.add(m); sw.push(m)
  }))
  s.strip.add(chart)
  // linked blocks
  const chain = new T.Group(), blockM = new T.MeshPhysicalMaterial({ color: "#0c3a2b", roughness: 0.42, clearcoat: 0.6 }), leaf = new T.MeshPhysicalMaterial({ color: "#cfe08a", roughness: 0.4, clearcoat: 0.5 })
  const blocks = [0, 1, 2].map(i => { const m = new T.Mesh(s.pads[0].geometry.clone().scale(3.1, 3.6, 8), i === 1 ? leaf : blockM); m.position.set((i - 1) * 1.95, 0, 0); m.castShadow = true; chain.add(m); return m })
  for (const x of [-0.97, 0.97]) { const l = new T.Mesh(new T.TorusGeometry(0.26, 0.065, 14, 40), new T.MeshPhysicalMaterial({ color: "#dfa72e", metalness: 0.7, roughness: 0.28 })); l.position.x = x; l.scale.x = 1.35; l.rotation.x = 0.5; chain.add(l) }
  s.scene.add(chain)

  s.renderer.compileAsync(s.scene, s.camera).catch(() => { })
  let p = 0
  const loop = () => {
    requestAnimationFrame(loop); if (!visible(story)) return
    const r = story.getBoundingClientRect(), goal = clamp(-r.top / (r.height - innerHeight)) * 6
    p = calm ? goal : mix(p, goal, 0.11)
    const now = Math.min(5, Math.floor(goal)); chaps.forEach((c, i) => c.classList.toggle("on", i === now))
    const small = innerWidth < 900, X = small ? 0 : 2.35 * Math.min(1, s.camera.aspect / 1.7), Y = small ? 1.1 : 0, Z = small ? 0.62 : 0.96
    const dip = part(p, 0.1, 0.5) * (1 - part(p, 0.72, 1.05)), wetK = part(p, 0.95, 1.7), tilt = part(p, 1.85, 2.25) * (1 - part(p, 2.55, 2.95)), seen = part(p, 1.95, 2.2) * (1 - part(p, 3.1, 3.4)), ch = part(p, 3.05, 3.55) * (1 - part(p, 4.0, 4.3)), sum = part(p, 4.05, 4.6), seal = part(p, 5.02, 5.5)
    s.strip.scale.setScalar(Z * (1 - seal * 0.9)); s.strip.visible = seal < 0.97
    s.strip.position.set(X - ch * (small ? 0.5 : 1.0) - sum * 0.1, Y + mix(0.75, -0.15, dip) * (1 - part(p, 0.75, 1.1)), 0)
    s.strip.rotation.set(mix(Math.PI, 0, part(p, 0.72, 1.15)) * 0 + 0.05 + tilt * 0.35, -0.32 * (1 - ch) * (1 - seen * 0.6) + tilt * 0.5 + mx * 0.14, (1 - part(p, 0.7, 1.05)) * Math.PI + tilt * 0.85)
    cup.position.set(X, Y - 2.2 - part(p, 0.72, 1.05) * 5.5, 0); cup.scale.setScalar(Z); cup.visible = p < 1.1
    frame.position.set(X, Y, 0.6); frame.scale.setScalar(Z * mix(1.35, 1, part(p, 1.95, 2.3))); frame.visible = seen > 0.01; line.opacity = seen
    frame.rotation.z = 0
    s.pads.forEach((m, i) => {
      const w = clamp(wetK * 2.2 - i * 0.12); m.material.color.copy(dry[i]).lerp(wet[i], ease(w)); m.material.clearcoat = w * 0.8 * (1 - part(p, 2.6, 3)); m.material.roughness = mix(0.85, 0.45, m.material.clearcoat)
      const h = m.userData.home, bad = i === 4
      if (sum > 0 && !bad) m.material.color.lerp(grey, sum * 0.5)
      m.position.set(h.x + (bad ? sum * 0.75 : 0), h.y, h.z + (bad ? sum * 0.9 : 0)); m.scale.setScalar(bad ? 1 + sum * 1.1 : 1)
      const L = locks[i]; L.material.opacity = part(p, 2.6 + i * 0.03, 2.72 + i * 0.03) * (1 - part(p, 3.2, 3.5)); L.scale.setScalar(2 - part(p, 2.6 + i * 0.03, 2.8 + i * 0.03)); L.visible = L.material.opacity > 0.01
    })
    chart.visible = ch > 0.01
    sw.forEach(m => { const u = m.userData, a = part(ch, u.i * 0.05, u.i * 0.05 + 0.45), f = part(p, 3.5, 3.75); m.material.opacity = a * (u.hit ? 1 : mix(1, 0.22, f)); m.position.x = mix(0.3, u.x, a); m.scale.setScalar(u.hit ? 1 + f * 0.22 : 1) })
    chain.visible = seal > 0.01; chain.position.set(X, Y, 0); chain.scale.setScalar(seal * (small ? 0.5 : 0.82)); chain.rotation.set(0.35, -0.5 + part(p, 5.1, 6) * 0.55 + mx * 0.2, 0.08)
    blocks.forEach((b, i) => b.position.y = (1 - part(p, 5.05 + i * 0.12, 5.45 + i * 0.12)) * 2.4)
    ticks.forEach((t, i) => t.style.background = goal / 6 * 10 > i ? "#" + wet[i].getHexString() : "#fff")
    s.draw()
  }
  requestAnimationFrame(loop)
} catch (e) { story.style.height = "auto"; $(".stick").style.cssText = "position:static;height:auto;padding:90px 24px"; chaps.forEach(c => c.style.cssText = "position:static;opacity:1;transform:none;margin:0 auto 60px"); console.warn("3D is off", e) }

$$('a[href^="#"]').forEach(a => a.addEventListener("click", e => { e.preventDefault(); glide($(a.getAttribute("href"))) }))

// --- ten pads you can press, and the organ behind each one
const ORGAN = JSON.parse($("#organs").textContent); let torso = null, chosen = 4
new IntersectionObserver((e, o) => {
  if (!e[0].isIntersecting) return
  o.disconnect()
  import("./body3d.js").then(m => { torso = m.bodyView($(".torso canvas"), $(".torso"), true); torso.onpick = k => show(PADS.findIndex(p => ORGAN[p.name] === k)); return torso.done }).then(() => show(chosen)).catch(x => console.warn("3D is off", x))
}, { rootMargin: "120% 0px" }).observe($("#pads"))
const PADS = JSON.parse($("#pads-data").textContent), box = $(".strip")
function show(i) {
  chosen = i; torso?.set({ pads: [{ name: PADS[i].name, result: "", normal: false, info: { organ: ORGAN[PADS[i].name] } }], focus: ORGAN[PADS[i].name] })
  $$("button", box).forEach((b, k) => { b.classList.toggle("on", k === i); b.setAttribute("aria-pressed", k === i) })
  const p = PADS[i]; $(".say h3").textContent = p.name; $(".say p").textContent = p.text
  $(".scale").replaceChildren(...p.levels.map(l => { const d = document.createElement("div"); d.style.background = l[0]; d.textContent = l[1]; if (l[2]) d.style.color = "#fff"; return d }))
  $(".say small").textContent = p.points ? `Adds ${p.points} points to the score when it is not normal.` : "Shown in the report. It does not change the score."
}
PADS.forEach((p, i) => { const b = document.createElement("button"); b.style.background = WET[i]; b.setAttribute("aria-label", p.name); b.onclick = () => show(i); b.onmouseenter = () => show(i); box.append(b) })
show(4)

// --- measured numbers, straight from the benchmark file
fetch("/accuracy").then(r => r.json()).then(d => {
  const q = { found: ["real, easy", "real, normal", "real, hard"], pads: ["drawn, easy", "drawn, normal", "drawn, hard"] }
  $$("[data-k]").forEach(e => { const [row, key] = e.dataset.k.split("|"), v = d[row]?.[key]; if (v == null) return; const i = e.querySelector("i"); i.dataset.w = v; e.querySelector("span").textContent = `${e.dataset.n} ${v}%`; e.classList.toggle("low", v < 26); if (e.closest(".seen")) i.style.width = v + "%" })
}).catch(() => {})
