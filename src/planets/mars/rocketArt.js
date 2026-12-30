import hull from './assets/airlock-hull.webp'
import doorFront from './assets/airlock-door-front.webp'
import doorBack from './assets/airlock-door-back.webp'
import railing from './assets/airlock-railing.webp'
import interior from './assets/airlock-interior.webp'

export const rocketImages = { hull, doorFront, doorBack, railing, interior }

// All sprites and landmarks use the coordinate space of the aligned lander artwork.
export const landerArt = {
  hull: { left: 60, top: 46, width: 744, height: 1072 },
  opening: { left: 447, top: 683, width: 95, height: 173 },
  // The two mounts in the closed and open frames share the axis at x = 559.
  door: { left: 445, top: 677, width: 114, height: 187 },
  railing: { left: 447, top: 799, width: 197, height: 97 },
  lamp: { left: 436, top: 724 },
  landing: { x: 432, y: 1116 },
  contactShadows: [
    { left: 191, top: 1015, width: 128, height: 23 },
    { left: 309, top: 1063, width: 126, height: 26 },
    { left: 496, top: 1001, width: 79, height: 18 },
    { left: 514, top: 1056, width: 54, height: 17 },
    { left: 710, top: 1016, width: 82, height: 23 },
    { left: 718, top: 1107, width: 137, height: 24, rotate: '-7deg' },
  ],
  // Clear of the rounded frame and the railing that crosses the lower aperture.
  threshold: { x: 494, y: 748, width: 73, height: 97 },
}
