// Shared parts for every 3D view: renderer, light, drag to turn, labels that follow a 3D point.
import * as THREE from "three"
import { RoomEnvironment } from "three/addons/RoomEnvironment.js"

export { THREE }
export const calm = matchMedia("(prefers-reduced-motion:reduce)").matches
export const mix = (a, b, t) => a + (b - a) * t
export const ease = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t) }

export function stage(canvas, { fov = 30, env = 0.5, shadow = true, turn = [0, 0], limit = [-0.2, 0.9], spin = 0 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
  let ratio = Math.min(devicePixelRatio, 1.75), slow = 0; renderer.setPixelRatio(ratio)
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.shadowMap.enabled = shadow; renderer.shadowMap.type = THREE.PCFSoftShadowMap
  const scene = new THREE.Scene()
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = env
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.01, 100)
  const s = { THREE, renderer, scene, camera, canvas, w: 1, h: 1, yaw: turn[0], pitch: turn[1], wantYaw: turn[0], wantPitch: turn[1], drag: false, tick: null, resize: null, seen: true, labels: [], touched: 0 }
  const fit = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    s.w = w; s.h = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); s.resize?.(w, h)
  }
  new ResizeObserver(fit).observe(canvas)
  new IntersectionObserver(e => { s.seen = e[0].isIntersecting }).observe(canvas)
  // drag sideways to turn. Vertical touch moves still scroll the page.
  let x = 0, y = 0
  canvas.style.touchAction = "pan-y"
  canvas.addEventListener("pointerdown", e => { s.drag = true; x = e.clientX; y = e.clientY; canvas.setPointerCapture(e.pointerId); canvas.classList.add("grab") })
  canvas.addEventListener("pointermove", e => {
    if (!s.drag) return
    s.wantYaw += (e.clientX - x) * 0.008; s.wantPitch = Math.min(limit[1], Math.max(limit[0], s.wantPitch + (e.clientY - y) * 0.005)); x = e.clientX; y = e.clientY; s.touched = performance.now()
  })
  for (const t of ["pointerup", "pointercancel"]) canvas.addEventListener(t, () => { s.drag = false; canvas.classList.remove("grab") })
  canvas.tabIndex = 0
  canvas.addEventListener("keydown", e => { const k = { ArrowLeft: -0.25, ArrowRight: 0.25 }[e.key]; if (k) { s.wantYaw += k; s.touched = performance.now(); e.preventDefault() } })
  const p = new THREE.Vector3(); let last = performance.now()
  const loop = now => {
    requestAnimationFrame(loop)
    const gap = now - last, dt = Math.min(0.05, gap / 1000); last = now
    if (!s.seen || !canvas.clientWidth) { slow = 0; return }
    // a weak graphics card gets fewer pixels, so the motion stays smooth
    if (gap > 24 && gap < 200) slow++; else if (slow) slow -= 0.25
    if (slow > 24 && ratio > 0.8) { slow = 0; ratio *= 0.8; renderer.setPixelRatio(ratio); fit() }
    if (s.w !== canvas.clientWidth || s.h !== canvas.clientHeight) fit()
    if (spin && !calm && !s.drag && now - s.touched > 2500) s.wantYaw += spin * dt
    const k = calm ? 1 : 1 - Math.exp(-dt * 7)
    s.yaw = mix(s.yaw, s.wantYaw, k); s.pitch = mix(s.pitch, s.wantPitch, k)
    s.tick?.(now / 1000, dt, k)
    renderer.render(scene, camera)
    for (const l of s.labels) {
      if (!l.at || l.off) { if (l.was !== 0) l.el.style.opacity = l.was = 0; continue }
      l.was = 1
      l.at(p).project(camera); l.el.style.opacity = p.z < 1 ? l.alpha ?? 1 : 0
      l.el.style.transform = `translate(${(p.x + 1) / 2 * s.w}px,${(1 - p.y) / 2 * s.h}px) translate(${l.shift || "-50%,-50%"})`
    }
  }
  requestAnimationFrame(loop); fit()
  return s
}

export const solid = (color, more = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.5, ...more })
