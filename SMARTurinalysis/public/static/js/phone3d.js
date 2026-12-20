// The start view: a phone hangs over a test strip and looks at it. During a reading it shows the real photo.
import { stage, solid, THREE, mix, calm } from "./stage.js"
import { RoundedBoxGeometry } from "three/addons/RoundedBoxGeometry.js"
import { DRY, WET } from "./strip3d.js"

export function phoneView(canvas) {
  const s = stage(canvas, { fov: 28, env: 0.6, turn: [-0.5, 0], limit: [-0.15, 0.5] })
  const sun = new THREE.DirectionalLight("#fff3dc", 2.6); sun.position.set(-5, 9, 4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.02; sun.shadow.radius = 6
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); s.scene.add(sun)
  const root = new THREE.Group(); s.scene.add(root)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.17 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; root.add(floor)
  // mat with a printed frame, like the paper under our own test photos
  const mat = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.05, 7.6, 3, 0.02), solid("#f7f7f0", { roughness: 0.95, clearcoat: 0 })); mat.position.y = 0.025; mat.receiveShadow = mat.castShadow = true; root.add(mat)
  const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(0.72, 6.5)), new THREE.LineBasicMaterial({ color: "#8fa58f" })); frame.rotation.x = -Math.PI / 2; frame.position.y = 0.056; root.add(frame)
  const strip = new THREE.Group(); strip.position.y = 0.08; root.add(strip)
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.04, 6.1, 3, 0.015), solid("#fbfbf7", { roughness: 0.35 })); body.castShadow = body.receiveShadow = true; strip.add(body)
  const geo = new RoundedBoxGeometry(0.42, 0.07, 0.34, 3, 0.02), dry = DRY.map(c => new THREE.Color(c)), wet = WET.map(c => new THREE.Color(c))
  const pads = dry.map((c, i) => { const m = new THREE.Mesh(geo, solid(c, { roughness: 0.9, clearcoat: 0 })); m.position.set(0, 0.05, -2.75 + i * 0.42); m.castShadow = m.receiveShadow = true; strip.add(m); return m })
  // phone
  const phone = new THREE.Group(); root.add(phone)
  const shell = new THREE.Mesh(new RoundedBoxGeometry(2.05, 0.16, 4.1, 6, 0.08), solid("#123528", { roughness: 0.3, clearcoat: 0.8, metalness: 0.2 })); shell.castShadow = true; phone.add(shell)
  const screenC = document.createElement("canvas"); screenC.width = 480; screenC.height = 980
  const g = screenC.getContext("2d"), tex = new THREE.CanvasTexture(screenC); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 3.8), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); screen.rotation.x = -Math.PI / 2; screen.position.y = 0.083; phone.add(screen)
  for (const [x, z] of [[-0.62, -1.6], [-0.62, -1.15]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.08, 32), solid("#0a1f17", { roughness: 0.1, clearcoat: 1 })); l.position.set(x, -0.1, z); phone.add(l) }
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.1), new THREE.MeshBasicMaterial({ color: "#e9c46a", transparent: true, opacity: 0.6, toneMapped: false, depthWrite: false })); beam.rotation.x = -Math.PI / 2; beam.position.y = 0.17; root.add(beam)
  let photo = null, busy = 0, z = 0
  const paint = t => {
    g.fillStyle = "#e9ebe2"; g.fillRect(0, 0, 480, 980)
    if (photo) { const k = Math.max(480 / photo.width, 980 / photo.height), w = photo.width * k, h = photo.height * k; g.drawImage(photo, (480 - w) / 2, (980 - h) / 2, w, h) }
    else {
      // the live picture: the part of the strip under the phone
      g.save(); g.translate(240, 490 - z * 250); g.fillStyle = "#f7f7f0"; g.fillRect(-190, -2000, 380, 4000); g.fillStyle = "#fff"; g.shadowColor = "rgba(0,0,0,.2)"; g.shadowBlur = 14; g.fillRect(-58, -760, 116, 1520); g.shadowBlur = 0
      pads.forEach((p, i) => { g.fillStyle = "#" + p.material.color.getHexString(); g.fillRect(-52, (-2.75 + i * 0.42) * 250 - 42, 104, 84); g.strokeStyle = "#0c3a2b"; g.lineWidth = 4; g.strokeRect(-60, (-2.75 + i * 0.42) * 250 - 50, 120, 100) }); g.restore()
    }
    if (busy > 0.02) { const y = (Math.sin(t * 2.4) + 1) / 2 * 980; const f = g.createLinearGradient(0, y - 130, 0, y); f.addColorStop(0, "rgba(233,196,106,0)"); f.addColorStop(1, `rgba(233,196,106,${0.55 * busy})`); g.fillStyle = f; g.fillRect(0, y - 130, 480, 130); g.fillStyle = `rgba(12,58,43,${busy})`; g.fillRect(0, y, 480, 5) }
    tex.needsUpdate = true
  }
  const api = { busy: false, photo(bitmap) { photo = bitmap }, }
  s.tick = (t, dt, k) => {
    busy = mix(busy, api.busy ? 1 : 0, k); const m = calm ? 0 : t
    z = mix(z, api.busy ? -0.3 : -0.85 + Math.sin(m * 0.55) * 0.75, calm ? 1 : 0.05)
    phone.position.set(0.1 + Math.sin(m * 0.7) * 0.08, mix(1.75, 2.5, busy) + Math.sin(m * 0.9) * 0.08, z); phone.rotation.set(mix(0.05, 0.62, busy), 0, mix(-0.1, 0, busy) + Math.sin(m * 0.6) * 0.03)
    beam.position.z = z; beam.material.opacity = 0.35 + Math.sin(m * 3) * 0.2
    pads.forEach((p, i) => p.material.color.copy(dry[i]).lerp(wet[i], (Math.sin(m * 0.5 - i * 0.35) + 1) / 2))
    root.rotation.y = s.yaw + Math.sin(m * 0.2) * 0.06
    const d = 12.4 * Math.max(1, 1.02 / s.camera.aspect); s.camera.position.set(0, d * Math.sin(0.82 + s.pitch), d * Math.cos(0.82 + s.pitch)); s.camera.lookAt(0, 0.75, 0.1)
    paint(t)
  }
  return api
}
