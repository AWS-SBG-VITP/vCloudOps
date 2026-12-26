export const CELL_SIZE = 700
export const STAR_DEPTH = 2800
export const WORLD_SPACING = 2400
export const PLANET_HORIZON = 3400
export const FOCAL_Z = 360

export function createFlight({ world, surface }) {
  const startZ = world.index * WORLD_SPACING
  return {
    world,
    phase: surface ? 'LANDED' : 'HUB',
    z: startZ,
    targetZ: startZ,
    destinationZ: startZ,
    zoom: surface ? 1 : 0,
    visibility: 1,
    story: 1,
    proximity: 1,
    autopilot: false,
    hover: false,
    paused: false,
    reduced: false,
    wake: () => {},
  }
}

export function shortestTrip(from, to, count) {
  const delta = to - from
  return Math.abs(delta) > count / 2 ? delta - Math.sign(delta) * count : delta
}

const PATH_LOOK_AHEAD = 520
const PATH_DIFF_STEP = 120
const _pPrev = { x: 0, y: 0, z: 0 }
const _pCurr = { x: 0, y: 0, z: 0 }
const _pNext = { x: 0, y: 0, z: 0 }
const _pAhead = { x: 0, y: 0, z: 0 }

function softClamp(value, limit) {
  return Math.tanh(value / limit) * limit
}

// Smooth, non-repeating 3D flight spline built from incommensurate, domain-warped
// harmonics so every stretch between worlds sweeps left/right and up/down differently.
// Works seamlessly for both forward (+s) and backward (-s) scroll travel.
export function sampleCameraPath(s, out = { x: 0, y: 0, z: 0 }) {
  const warpX = 0.62 * Math.sin(s * 0.00017 + 0.9) + 0.28 * Math.cos(s * 0.00041 - 0.5)
  const x =
    Math.sin(s * 0.00043 + warpX) * 235 +
    Math.sin(s * 0.00103 + 1.35 + 0.45 * Math.cos(s * 0.00037)) * 115 +
    Math.cos(s * 0.00219 + 0.72) * 38

  const warpY = 0.54 * Math.cos(s * 0.00013 + 1.6) + 0.26 * Math.sin(s * 0.00031 + 0.8)
  const y =
    Math.cos(s * 0.00039 + warpY) * 145 +
    Math.sin(s * 0.00091 + 2.15 + 0.38 * Math.sin(s * 0.00029)) * 74 +
    Math.sin(s * 0.00187 + 1.08) * 24

  out.x = x
  out.y = y
  out.z = -s
  return out
}

// Samples target camera position, look-ahead yaw/pitch, and curvature-driven bank/roll.
// Uses zero-allocation scratch points so it is safe to call every animation frame.
export function sampleCameraPose(s, time = 0, out = {}) {
  sampleCameraPath(s - PATH_DIFF_STEP, _pPrev)
  sampleCameraPath(s, _pCurr)
  sampleCameraPath(s + PATH_DIFF_STEP, _pNext)
  sampleCameraPath(s + PATH_LOOK_AHEAD, _pAhead)

  // Gentle organic zero-G drift added on top of the spatial curve.
  const driftX =
    Math.sin(time * 0.24 + Math.sin(time * 0.09) * 0.7) * 28 +
    Math.cos(time * 0.43 + 1.2) * 11
  const driftY =
    Math.cos(time * 0.19 + Math.cos(time * 0.07) * 0.6) * 20 +
    Math.sin(time * 0.37 + 0.4) * 8
  const driftRoll =
    Math.sin(time * 0.21 + Math.sin(time * 0.08) * 0.5) * 0.036 +
    Math.cos(time * 0.11 + 1.3) * 0.02

  const dx = _pAhead.x - _pCurr.x
  const dy = _pAhead.y - _pCurr.y
  const invEpsSq = 1 / (PATH_DIFF_STEP * PATH_DIFF_STEP)
  const ddx = (_pNext.x - 2 * _pCurr.x + _pPrev.x) * invEpsSq
  const ddy = (_pNext.y - 2 * _pCurr.y + _pPrev.y) * invEpsSq

  // In OGL 'YXZ' order facing -Z:
  //   yaw   < 0 turns right (+X), yaw   > 0 turns left (-X)
  //   pitch > 0 tilts up    (+Y), pitch < 0 tilts down (-Y)
  //   roll  < 0 banks right (CW), roll  > 0 banks left (CCW)
  out.pathX = _pCurr.x
  out.pathY = _pCurr.y
  out.x = _pCurr.x + driftX
  out.y = _pCurr.y + driftY
  out.z = _pCurr.z
  out.yaw = softClamp(Math.atan2(-dx, PATH_LOOK_AHEAD) * 1.15, 0.28)
  out.pitch = softClamp(Math.atan2(dy, Math.hypot(dx, PATH_LOOK_AHEAD)) * 1.18 + ddy * 260, 0.2)
  out.curvatureX = ddx
  out.curvatureY = ddy
  out.roll = softClamp(-ddx * 1050 + driftRoll, 0.3)
  return out
}

// Orthonormal camera basis matching OGL default Euler order 'YXZ': R = Ry(yaw) * Rx(pitch) * Rz(roll).
// forward points along local -Z (into the scene).
export function computeCameraBasis(pitch, yaw, roll, out = {}) {
  const cy = Math.cos(yaw)
  const sy = Math.sin(yaw)
  const cp = Math.cos(pitch)
  const sp = Math.sin(pitch)
  const cr = Math.cos(roll)
  const sr = Math.sin(roll)

  out.rX = cy * cr + sy * sp * sr
  out.rY = cp * sr
  out.rZ = -sy * cr + cy * sp * sr

  out.uX = -cy * sr + sy * sp * cr
  out.uY = cp * cr
  out.uZ = sy * sr + cy * sp * cr

  out.fX = -sy * cp
  out.fY = sp
  out.fZ = -cy * cp
  return out
}
