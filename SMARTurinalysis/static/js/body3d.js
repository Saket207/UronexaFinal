// The 3D body. Organs: Human Reference Atlas (HuBMAP), CC BY 4.0, made smaller. The outline is a smooth shape.
import { stage, solid, THREE, mix, calm } from "./stage.js"

const ORGANS = {
  kidneys: { parts: ["kidney_l", "kidney_r"], color: "#a8584a", name: "Kidneys", from: 0.62 },
  bladder: { parts: ["bladder"], color: "#d58f78", name: "Bladder", from: 0.5 },
  liver: { parts: ["liver"], color: "#8a4436", name: "Liver", from: 0.72 },
  pancreas: { parts: ["pancreas"], color: "#d9a85f", name: "Pancreas", from: 0.5 },
}
const OTHER = { ureter_l: "#e3bd72", ureter_r: "#e3bd72", artery: "#b4503f", vein: "#54748c" }

async function load(url) {
  const b = await (await fetch(url)).arrayBuffer(), n = new DataView(b).getUint32(0, true)
  const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), out = {}
  let o = 4 + n
  for (const m of meta) {
    const q = new Uint16Array(b.slice(o, o += m.v * 6)), f = new Uint16Array(b.slice(o, o += m.f * 6)), p = new Float32Array(q.length)
    for (let i = 0; i < q.length; i++) p[i] = m.lo[i % 3] + q[i] / 65535 * (m.hi[i % 3] - m.lo[i % 3])
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setIndex(new THREE.BufferAttribute(f, 1)); g.computeVertexNormals()
    out[m.name] = g
  }
  return out
}

const glass = color => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color(color) }, a: { value: 0 } },
  vertexShader: "varying vec3 n,v;varying float y;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);y=position.y;gl_Position=projectionMatrix*p;}",
  fragmentShader: "uniform vec3 c;uniform float a;varying vec3 n,v;varying float y;void main(){float f=pow(1.-abs(dot(n,v)),2.1);float low=smoothstep(-.03,.13,y);gl_FragColor=vec4(c,(f*.78+.05)*a*low);}",
})

export function bodyView(canvas, holder, alone) {
  const s = stage(canvas, { fov: 26, env: 0.55, shadow: false, limit: [-0.5, 0.7] })
  const key = new THREE.DirectionalLight("#fff2da", 2.4); key.position.set(-1.5, 2, 3)
  const back = new THREE.DirectionalLight("#cfe08a", 1.4); back.position.set(2, 1, -3); s.scene.add(key, back)
  const root = new THREE.Group(); s.scene.add(root)
  const organs = {}, rest = [], pins = []
  const look = { y: 0.43, x: 0, z: 0, d: 2.3 }, want = { ...look }
  let focus = null, hot = new Set(), born = 0, ready = false, shift = 0.12, hover = null

  const done = load("/static/models/anatomy.bin").then(g => {
    for (const [k, o] of Object.entries(ORGANS)) {
      const mat = solid(o.color, { roughness: 0.42, clearcoat: 0.5, emissive: "#000000", transparent: true }), group = new THREE.Group()
      for (const p of o.parts) { const m = new THREE.Mesh(g[p], mat); m.userData.organ = k; group.add(m) }
      const c = new THREE.Box3().setFromObject(group).getCenter(new THREE.Vector3()); root.add(group)
      organs[k] = { ...o, mat, group, c, base: new THREE.Color(o.color), heat: 0, fade: 1 }
      const el = document.createElement("button"); el.className = "pin"; el.type = "button"; holder.append(el)
      const side = k === "liver" ? -1 : 1
      const pin = { el, organ: k, off: true, shift: side < 0 ? "-100%,-50%" : "0,-50%", at: v => { v.copy(c); v.x += side * (k === "kidneys" ? 0.15 : 0.13); v.y += { kidneys: -0.07, pancreas: 0.07, liver: 0.05, bladder: 0 }[k]; return root.localToWorld(v) } }
      el.classList.toggle("left", side < 0); el.onclick = () => api.onpick?.(k); pins.push(pin); s.labels.push(pin)
    }
    for (const [k, c] of Object.entries(OTHER)) { const mat = solid(c, { transparent: true, opacity: k.startsWith("u") ? 0.95 : 0.5, roughness: 0.6 }); const m = new THREE.Mesh(g[k], mat); m.userData.base = mat.opacity; root.add(m); rest.push(m) }
    const skin = new THREE.Mesh(g.body, glass("#f0e3c0")); skin.renderOrder = 5; root.add(skin); rest.skin = skin
    ready = true; born = performance.now() / 1000; api.set(api.state)
  }).catch(e => { holder.classList.add("no3d"); console.warn("The 3D body is off", e) })

  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2()
  const under = e => { if (!ready) return null; const r = canvas.getBoundingClientRect(); mouse.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(mouse, s.camera); return ray.intersectObjects(Object.values(organs).map(o => o.group), true)[0]?.object.userData.organ || null }
  canvas.addEventListener("pointermove", e => { if (!s.drag) { hover = under(e); canvas.style.cursor = hover ? "pointer" : "grab" } })
  let downAt = 0, dx = 0; canvas.addEventListener("pointerdown", e => { downAt = performance.now(); dx = e.clientX })
  canvas.addEventListener("pointerup", e => { if (performance.now() - downAt < 300 && Math.abs(e.clientX - dx) < 6) { const o = under(e); if (o) api.onpick?.(o) } })

  s.resize = (w, h) => { shift = w < 900 || alone ? 0 : 0.07; s.camera.setViewOffset(w, h, -w * shift, 0, w, h); want.d = focus ? ORGANS[focus].from * (alone ? 1.75 : w < 900 ? 1.5 : 1.25) : w < 900 ? 2.7 : 2.35 }
  s.tick = (t, dt, k) => {
    const slow = calm ? 1 : 1 - Math.exp(-dt * 3.2); for (const i in look) look[i] = mix(look[i], want[i], slow)
    const sway = calm || s.drag || performance.now() - s.touched < 2500 ? 0 : Math.sin(t * 0.45) * 0.22
    root.rotation.set(s.pitch, s.yaw + sway, 0)
    const f = new THREE.Vector3(look.x, look.y, look.z).applyEuler(root.rotation)
    s.camera.position.set(f.x, f.y, f.z + look.d); s.camera.lookAt(f)
    if (!ready) return
    const on = calm ? 1 : Math.min(1, (t - born) / 1.6)
    rest.skin.material.uniforms.a.value = on * (focus ? 0.22 : 1)
    let i = 0
    for (const [n, o] of Object.entries(organs)) {
      const show = calm ? 1 : Math.min(1, Math.max(0, (t - born - 0.4 - i++ * 0.18) / 0.7)), bad = hot.has(n)
      o.heat = mix(o.heat, bad ? 0.75 + (calm ? 0 : Math.sin(t * 2.6) * 0.25) : hover === n ? 0.3 : 0, k); o.fade = mix(o.fade, focus && focus !== n ? 0.16 : 1, k)
      o.mat.opacity = show * o.fade; o.mat.depthWrite = o.fade > 0.6; o.group.scale.setScalar(1)
      o.mat.color.copy(o.base).lerp(HOT, o.heat * 0.72); o.mat.emissive.copy(HOT).multiplyScalar(o.heat * 0.5)
    }
    for (const m of rest) m.material.opacity = m.userData.base * on * (focus ? 0.4 : 1)
  }
  const HOT = new THREE.Color("#ff5a2c")
  const api = {
    state: { pads: [], focus: null }, onpick: null, done,
    set(state) {
      api.state = state; focus = state.focus; hot = new Set(state.pads.filter(p => !p.normal).map(p => p.info.organ))
      const o = focus && organs[focus]
      Object.assign(want, o ? { x: focus === "kidneys" ? 0 : o.c.x, y: o.c.y, z: o.c.z } : { x: 0, y: 0.43, z: 0 }); s.resize(s.w, s.h)
      if (o) { s.wantYaw = focus === "kidneys" ? Math.PI * 0.82 : focus === "pancreas" ? -0.15 : 0.1; s.wantPitch = 0.08 } else { s.wantYaw = 0; s.wantPitch = 0 }
      for (const p of pins) {
        const bad = state.pads.filter(x => !x.normal && x.info.organ === p.organ)
        p.off = !ready || !!focus; p.el.classList.toggle("hot", bad.length > 0); p.el.tabIndex = p.off ? -1 : 0; p.el.style.pointerEvents = p.off ? "none" : ""
        p.el.replaceChildren(Object.assign(document.createElement("b"), { textContent: ORGANS[p.organ].name }), Object.assign(document.createElement("span"), { textContent: bad.length ? bad.map(x => `${x.name} ${x.result.toLowerCase()}`).join(", ") : "Nothing found" }))
      }
    },
  }
  return api
}
