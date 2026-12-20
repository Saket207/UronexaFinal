// 3D graphs: the ten pads as towers of chart colours, all readings as a landscape, and the score tower.
import { stage, solid, THREE, mix, ease, calm } from "./stage.js"
import { RoundedBoxGeometry } from "three/addons/RoundedBoxGeometry.js"

const label = (holder, cls, text) => { const e = document.createElement("div"); e.className = "lab " + cls; if (text) e.textContent = text; holder.append(e); return e }
export const SHORT = { Urobilinogen: "Urobil.", Bilirubin: "Bilirubin", Ketones: "Ketones", Blood: "Blood", Protein: "Protein", Nitrite: "Nitrite", Leukocytes: "Leuko.", Glucose: "Glucose", "Specific gravity": "Gravity", pH: "pH" }
const clear = g => { for (const c of [...g.children]) { g.remove(c); c.material?.dispose?.() } }

export function padGraph(canvas, holder, tip) {
  const s = stage(canvas, { fov: 24, env: 0.6, turn: [-0.42, 0.34], limit: [0.08, 1.2] })
  const sun = new THREE.DirectionalLight("#fff4df", 2.5); sun.position.set(-5, 9, 6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.03; sun.shadow.radius = 4
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 }); s.scene.add(sun)
  const root = new THREE.Group(), bars = new THREE.Group(); root.add(bars); s.scene.add(root)
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1, 0.12, 1), solid("#ffffff", { roughness: 0.9, clearcoat: 0 })); floor.receiveShadow = true; floor.position.y = -0.06; root.add(floor)
  const slab = new RoundedBoxGeometry(0.78, 0.4, 0.78, 3, 0.05), tall = new RoundedBoxGeometry(0.72, 1, 0.5, 3, 0.04), cap = new RoundedBoxGeometry(0.56, 0.1, 0.56, 3, 0.03), card = new RoundedBoxGeometry(0.7, 0.05, 0.7, 2, 0.02)
  let born = 0, wide = 10, deep = 1, high = 3, dist = 16, aim = 1.1, d = 16, names = []
  const start = () => { born = performance.now() / 1000 }
  new IntersectionObserver(e => { if (e[0].isIntersecting && e[0].intersectionRatio > 0.3) start() }, { threshold: [0, 0.35] }).observe(canvas)

  function reset(pads, depth) {
    clear(bars); for (const l of s.labels) l.el.remove(); s.labels = []; wide = 10; deep = depth
    floor.scale.set(wide + 0.6, 1, depth + 0.8)
    names = pads.map((p, i) => { const el = label(holder, "name" + (p.normal ? "" : " bad")), small = canvas.clientWidth < 700; el.append(Object.assign(document.createElement("b"), { textContent: SHORT[p.name] }), depth > 1 ? "" : Object.assign(document.createElement("span"), { textContent: p.result })); const l = { el, at: v => root.localToWorld(v.set(i - 4.5, 0.02, depth / 2 + (small ? 0.6 + i % 2 * 0.75 : 0.95))) }; s.labels.push(l); return l })
    start()
  }
  const api = {
    // every step of the chart is one slab. Solid = reached, see-through = not reached.
    one(pads) {
      reset(pads, 1); high = Math.max(...pads.map(p => p.scale.length)) * 0.43; aim = high * 0.2; dist = 16.2
      pads.forEach((p, i) => p.scale.forEach((l, k) => {
        const on = k <= p.level, m = new THREE.Mesh(slab, solid(l[0], on ? { roughness: 0.55 } : { transparent: true, opacity: 0.16, roughness: 0.9, clearcoat: 0, depthWrite: false }))
        m.castShadow = on; m.receiveShadow = on; m.position.set(i - 4.5, 0.2 + k * 0.43, 0)
        m.userData = { y: m.position.y, wait: i * 0.05 + k * 0.07, text: [p.name, `${l[1]}${/^(0|found)$/.test(l[2]) ? "" : ", " + l[2]}`, k === p.level ? "Your result" : on ? "Passed" : "Not reached"] }; bars.add(m)
      }))
      // your own pad, in the colour from the photo, lies on top of the step it matched
      pads.forEach((p, i) => {
        const y = 0.2 + p.level * 0.43, m = new THREE.Mesh(cap, solid(p.color, { roughness: 0.8, clearcoat: 0 })), rim = new THREE.Mesh(card, solid("#ffffff", { roughness: 0.9, clearcoat: 0 })); m.castShadow = rim.castShadow = true
        for (const [o, h] of [[rim, 0.235], [m, 0.285]]) { o.position.set(i - 4.5, y + h, 0); o.userData = { y: y + h, wait: 0.75 + i * 0.05, text: [p.name, "Your pad", p.result] }; bars.add(o) }
        if (!p.normal) { const el = label(holder, "val bad", p.result); s.labels.push({ el, at: v => root.localToWorld(v.set(i - 4.5, y + 0.75, 0)) }) }
      })
    },
    // each row = one reading. Height = steps above normal. A flat tile means normal.
    all(list) {
      const rows = list.slice(0, 8); reset(rows[0].pads, rows.length); const order = rows[0].pads.map(p => p.name); aim = 0.7; dist = 17.5 + rows.length * 0.5; high = 2.4
      rows.forEach((r, z) => {
        order.forEach((n, i) => {
          const p = r.pads.find(x => x.name === n); if (!p) return
          const first = Math.max(0, p.scale ? p.scale.findIndex(l => !l[3]) : 1), up = p.normal ? 0 : p.level - first + 1, h = 0.12 + up * 0.5
          const m = new THREE.Mesh(tall, solid(p.color, { roughness: 0.6 })); m.castShadow = m.receiveShadow = true; m.position.set(i - 4.5, h / 2, rows.length / 2 - 0.5 - z)
          m.userData = { h, wait: z * 0.12 + i * 0.03, text: [p.name, `${p.result}${/^(0|found)$/.test(p.value) ? "" : ", " + p.value}`, new Date(r.time).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })] }; bars.add(m)
        })
        const el = label(holder, "row", z ? new Date(r.time).toLocaleDateString([], { day: "numeric", month: "short" }) : "Newest"); s.labels.push({ el, shift: "0,-50%", at: v => root.localToWorld(v.set(5.45, 0.05, rows.length / 2 - 0.5 - z)) })
      })
    },
  }
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(); let over = null
  canvas.addEventListener("pointermove", e => {
    const r = canvas.getBoundingClientRect(); mouse.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(mouse, s.camera)
    const hit = s.drag ? null : ray.intersectObjects(bars.children)[0]?.object; over = hit || null
    tip.classList.toggle("show", !!hit); if (hit) { tip.style.transform = `translate(${e.clientX - r.left}px,${e.clientY - r.top}px) translate(-50%,-125%)`; tip.replaceChildren(...hit.userData.text.map((t, i) => Object.assign(document.createElement(i ? "span" : "b"), { textContent: t }))) }
  })
  canvas.addEventListener("pointerleave", () => { over = null; tip.classList.remove("show") })
  s.tick = (t, dt, k) => {
    d = mix(d, dist * Math.max(1, 1.7 / Math.max(0.5, s.camera.aspect)), k)
    root.rotation.y = s.yaw + (calm || s.drag ? 0 : Math.sin(t * 0.3) * 0.05)
    s.camera.position.set(0, aim + Math.sin(s.pitch) * d, Math.cos(s.pitch) * d); s.camera.lookAt(0, aim, 0)
    for (const m of bars.children) {
      const u = m.userData, g = calm ? 1 : ease((t - born - u.wait) / 0.75)
      if (u.h) { m.scale.y = Math.max(0.01, u.h * g); m.position.y = m.scale.y / 2 } else { m.position.y = u.y + (1 - g) * 3.2; m.scale.setScalar(g < 0.02 ? 0.001 : 1) }
      m.material.emissive?.setScalar(m === over ? 0.12 : 0)
    }
    for (const l of s.labels) if (l.el.classList.contains("val")) l.alpha = calm ? 1 : ease((t - born - 0.9) / 0.4)
  }
  return api
}

// The score as a tower from 0 to 100. Every reason is one part of it.
const AREA = { "Urinary tract": "#4fb3a5", Kidney: "#dfa72e", "Sugar balance": "#e98c50", Liver: "#a65a73" }
export function scoreTower(canvas, holder) {
  const s = stage(canvas, { fov: 22, env: 0.55, turn: [0.5, 0.2], limit: [0.02, 0.8], spin: 0.12 })
  const sun = new THREE.DirectionalLight("#fff4df", 2.4); sun.position.set(-4, 7, 5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = 0.03; s.scene.add(sun)
  const root = new THREE.Group(), parts = new THREE.Group(); s.scene.add(root); root.add(parts)
  const H = 4.4, base = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.6, 0.16, 64), solid("#15523d", { roughness: 0.7 })); base.position.y = -0.08; base.receiveShadow = true; root.add(base)
  root.add(Object.assign(new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.06, H, 48, 1, true), new THREE.MeshPhysicalMaterial({ color: "#eaf6dc", transparent: true, opacity: 0.13, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false })), { renderOrder: 3 })).children.at(-1).position.y = H / 2
  for (const [v, n] of [[10, "10 repeat"], [30, "30 show a doctor"], [60, "60 see a doctor soon"], [100, "100"]]) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.014, 8, 80), new THREE.MeshBasicMaterial({ color: "#e9c46a", transparent: true, opacity: 0.75 })); r.rotation.x = Math.PI / 2; r.position.y = v / 100 * H; root.add(r)
    s.labels.push({ el: label(holder, "mark", n), shift: "0,-50%", at: p => p.set(1.3, v / 100 * H, 0) })
  }
  let born = 0; new IntersectionObserver(e => { if (e[0].isIntersecting) born = performance.now() / 1000 }, { threshold: 0.3 }).observe(canvas)
  s.resize = (w, h) => s.camera.setViewOffset(w, h, w * (w < 500 ? 0.2 : 0.1), 0, w, h)
  s.tick = t => {
    root.rotation.y = s.yaw; const d = 14.5 * Math.max(1, 0.8 / s.camera.aspect); s.camera.position.set(0, H / 2 + Math.sin(s.pitch) * d, Math.cos(s.pitch) * d); s.camera.lookAt(0, H / 2 - 0.1, 0)
    parts.children.forEach((m, i) => { const g = calm ? 1 : ease((t - born - 0.3 - i * 0.22) / 0.6); m.position.y = m.userData.y + (1 - g) * 2.6; m.visible = g > 0.01 })
  }
  return {
    color: AREA,
    set(reasons, score) {
      clear(parts); let y = 0; const sum = reasons.reduce((a, r) => a + r.points, 0), k = sum ? score / sum : 1
      for (const r of reasons) { const h = r.points * k / 100 * H, m = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.98, Math.max(0.02, h - 0.045), 56), solid(AREA[r.area], { roughness: 0.4, clearcoat: 0.5 })); m.castShadow = m.receiveShadow = true; m.userData.y = y + h / 2; parts.add(m); y += h }
      born = performance.now() / 1000
    },
  }
}
