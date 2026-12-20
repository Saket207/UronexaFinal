// One soft scroll for every page. People who ask for less motion keep the normal scroll.
import Lenis from "lenis"
export const calm = matchMedia("(prefers-reduced-motion:reduce)").matches
const l = calm ? null : new Lenis({ lerp: 0.11, anchors: false, autoRaf: true })
export const glide = (to, now) => l ? l.scrollTo(to, { immediate: !!now, force: true, offset: typeof to === "number" ? 0 : -66, duration: 1.2 }) : typeof to === "number" ? scrollTo(0, to) : to.scrollIntoView()
