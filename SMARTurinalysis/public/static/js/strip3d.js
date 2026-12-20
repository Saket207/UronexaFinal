// The 3D test strip. One model is used for the hero and for the scroll story.
import * as THREE from "three"
import { RoundedBoxGeometry } from "three/addons/RoundedBoxGeometry.js"
import { RoomEnvironment } from "three/addons/RoomEnvironment.js"

export const DRY = ["#f1e9cc", "#ead7bf", "#e6cdb4", "#f5b928", "#dfcf95", "#efe9d3", "#e9dbd3", "#4fbfb0", "#dfb73c", "#f5a069"]
export const WET = ["#f0e2c8", "#e8d8bd", "#d5c3a8", "#dcb35c", "#b3c282", "#e6cbae", "#d5cfb2", "#b4cb98", "#c8cd9a", "#dcbf88"]
const GAP = 0.46, TOP = 2.62

function pulp() { // paper-like surface for the pads
  const c = document.createElement("canvas"); c.width = c.height = 128
  const g = c.getContext("2d"), d = g.createImageData(128, 128)
  for (let i = 0; i < d.data.length; i += 4) { const v = 118 + Math.random() * 90; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255 }
  g.putImageData(d, 0, 0)
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t
}

export function makeScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
  let ratio = Math.min(devicePixelRatio, 1.75), slow = 0, last = 0; renderer.setPixelRatio(ratio)
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 0.94
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap
  const scene = new THREE.Scene()
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.5
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100); camera.position.set(0, 0, 15)
  const sun = new THREE.DirectionalLight("#fff3dc", 2.3); sun.position.set(-4, 6, 9); sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 }); sun.shadow.radius = 5; sun.shadow.normalBias = 0.02
  scene.add(sun)
  const strip = new THREE.Group()
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.5, 6.6, 0.045, 4, 0.02), new THREE.MeshPhysicalMaterial({ color: "#f7f7f2", roughness: 0.34, clearcoat: 0.5 }))
  body.receiveShadow = body.castShadow = true; body.position.y = -0.28; strip.add(body)
  const bump = pulp(), geo = new RoundedBoxGeometry(0.43, 0.35, 0.075, 4, 0.02)
  const pads = DRY.map((c, i) => {
    const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.85, bumpMap: bump, bumpScale: 0.7, clearcoat: 0 }))
    m.castShadow = m.receiveShadow = true; m.position.set(0, TOP - i * GAP, 0.06); m.userData.home = m.position.clone(); strip.add(m); return m
  })
  scene.add(strip)
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix()
  }
  new ResizeObserver(size).observe(canvas); size()
  // a weak graphics card gets fewer pixels, so the motion stays smooth
  const draw = () => {
    const now = performance.now(), gap = now - last; last = now
    if (gap > 24 && gap < 200) slow++; else if (slow) slow -= 0.25
    if (slow > 24 && ratio > 0.8) { slow = 0; ratio *= 0.8; renderer.setPixelRatio(ratio); size() }
    renderer.render(scene, camera)
  }
  return { draw, THREE, renderer, scene, camera, strip, pads, body, GAP, TOP }
}
