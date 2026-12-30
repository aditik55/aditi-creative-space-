// How Aditi walks. The ground she covers turns the cycle, planted feet stay
// where they landed, and the rest of the body follows from there.
// Only three may be imported here, so Node can run the same code in its checks.
import * as T from 'three'

const { damp, lerp, clamp, smoothstep, degToRad } = T.MathUtils
const TAU = Math.PI * 2

export interface Stride {
  /** Metres per second at a relaxed walk, and the length of one step at that speed. */
  cruise: number
  step: number
}
/** Her size in the city, and where the joints sit in the model (see scripts/aditi.mjs). */
export const body = { scale: 0.64, sole: -1.5875, hip: [0.128, 0.14], thigh: 0.66, shin: 0.74, ankle: 0.3275 }
const unit = body.scale
/** Metres. The sole touches the ground from the heel edge to the ball of the toes. */
const sole = { heel: -0.068, toe: 0.166, up: body.ankle * unit }
const leg = (body.thigh + body.shin) * unit
const rest = body.hip[0] * unit
/** Share of a cycle that a foot spends on the ground. */
const STANCE = 0.6
const cadence = 3.4
const reach = 0.985
const angles = {
  strike: degToRad(-15),
  push: degToRad(39),
  pelvis: degToRad(5),
  drop: degToRad(3.5),
  torso: degToRad(7),
  tilt: degToRad(1.5),
  arm: degToRad(19),
  elbow: degToRad(11),
  /** How far the body may turn over a planted foot, and how far one step may turn. */
  twist: degToRad(34),
  pivot: degToRad(92),
}
const wrap = (a: number) => T.MathUtils.euclideanModulo(a + Math.PI, TAU) - Math.PI
const ease = (t: number) => t * t * (3 - 2 * t)
/** The same, but already under way at the start, like a foot that pushes off. */
const fling = (t: number) => ease(t) + 0.62 * t * (1 - t) ** 2 - 0.2 * t * t * (1 - t)

interface Foot {
  side: number
  /** Where in the cycle this foot is compared with the right one. */
  offset: number
  air: boolean
  /** 0 to 1 through a swing. */
  u: number
  /** The point on the ground under the ankle, its height, the way it points and its roll. */
  x: number
  z: number
  y: number
  heading: number
  pitch: number
  from: { x: number; z: number; y: number; heading: number; pitch: number }
  to: { x: number; z: number; y: number; heading: number }
  /** How high this swing lifts it. */
  rise: number
  /** A foot that can no longer hold its spot follows the body until it lands again. */
  loose: boolean
  /** How far the body may turn away from it. */
  give: number
  /** The ankle in the world. */
  ankle: T.Vector3
}
const newFoot = (side: number, offset: number): Foot => ({
  side,
  offset,
  air: false,
  u: 0,
  x: 0,
  z: 0,
  y: 0,
  heading: 0,
  pitch: 0,
  from: { x: 0, z: 0, y: 0, heading: 0, pitch: 0 },
  to: { x: 0, z: 0, y: 0, heading: 0 },
  rise: 0,
  loose: false,
  give: angles.twist,
  ankle: new T.Vector3(),
})
const names = ['Pelvis', 'Torso', 'Head', 'HipR', 'KneeR', 'AnkleR', 'HipL', 'KneeL', 'AnkleL', 'UpperR', 'ForeR', 'UpperL', 'ForeL', 'HemR', 'HemL'] as const
type Name = (typeof names)[number]
const limbs: Name[] = ['HipR', 'KneeR', 'AnkleR', 'HipL', 'KneeL', 'AnkleL']

const xAxis = new T.Vector3(1, 0, 0)
const right = new T.Vector3(),
  up = new T.Vector3(),
  front = new T.Vector3(),
  hipAt = new T.Vector3(),
  aim = new T.Vector3(),
  basis = new T.Matrix4(),
  hold = new T.Quaternion(),
  thighTurn = new T.Quaternion(),
  turn = new T.Quaternion(),
  euler = new T.Euler()

export class Walker {
  /** Where the body is, which way it faces and how high the ground under it is. */
  x = 0
  z = 0
  yaw = 0
  height = 0
  speed = 0
  /** 0 to 1 through two steps, counted from the right heel landing. */
  phase = 0
  walking = false
  /** Feet together, nothing left to do: the standing clip has the whole body. */
  idle = true
  /** 0 while standing, 1 in a full walk. */
  amount = 0
  /** Metres the pelvis sits below its standing height, and how far it sways to the right. */
  sink = 0
  sway = 0
  pelvisYaw = 0
  torsoYaw = 0
  /** Right, then left. */
  readonly feet = [newFoot(1, 0), newFoot(-1, 0.5)]
  private ready = false
  private fresh = true
  private extension = 1
  /** The speed her steps are cut to. It grows gently, so the first steps stay short. */
  private tempo = 0
  /** How low the planted feet pulled the hips in the last frame. */
  private strain = 0
  /** The speed of this very frame. */
  private now = 0
  /** Metres to where the walk ends. */
  private left = Infinity
  private headX = 0
  private headZ = 1
  /** How sharply the path bends, in radians per metre. */
  private bending = 0
  private lastMoved = 1
  private joints = new Map<Name, { node: T.Object3D; turn: T.Quaternion; at: T.Vector3; shown: T.Quaternion }>()
  /** Whether `shown` holds the frame before this one. */
  private follows = false
  private lapse = 0
  private dirty = false
  private ground: (x: number, z: number) => number
  private stride: Stride
  constructor(stride: Stride, ground: (x: number, z: number) => number = () => 0) {
    this.stride = stride
    this.ground = ground
  }
  attach(root: T.Object3D) {
    this.joints.clear()
    this.dirty = this.follows = false
    for (const name of names) {
      const node = root.getObjectByName(name)
      if (node) this.joints.set(name, { node, turn: node.quaternion.clone(), at: node.position.clone(), shown: node.quaternion.clone() })
    }
  }
  /** The mixer skips values that have not changed, so give it back its own pose before it runs. */
  restore() {
    if (!this.dirty) return
    this.dirty = false
    for (const { node, turn, at } of this.joints.values()) {
      node.quaternion.copy(turn)
      node.position.copy(at)
    }
  }
  /** Feet together at this spot, as if she had always stood here. */
  reset(x: number, z: number, yaw: number) {
    Object.assign(this, { x, z, yaw, speed: 0, phase: 0, walking: false, idle: true, amount: 0, sink: 0, sway: 0 })
    Object.assign(this, { pelvisYaw: 0, torsoYaw: 0, ready: true, fresh: true, follows: false, extension: 1, tempo: 0, strain: 0, now: 0, bending: 0, left: Infinity, lastMoved: 1 })
    this.height = this.ground(x, z)
    this.headX = Math.sin(yaw)
    this.headZ = Math.cos(yaw)
    for (const foot of this.feet) {
      foot.air = foot.loose = false
      foot.u = foot.pitch = 0
      foot.heading = yaw
      foot.x = x + Math.cos(yaw) * rest * foot.side
      foot.z = z - Math.sin(yaw) * rest * foot.side
      foot.y = this.level(foot.x, foot.z, yaw)
      this.lift(foot)
    }
  }
  /**
   * Moves her to a spot. She looks along `heading` while she walks and turns to `facing`
   * when she stops, after finishing her step and bringing her feet together. Knowing how
   * much way is `left` lets her shorten the last steps.
   */
  update(x: number, z: number, heading: number, facing: number, delta: number, left = Infinity) {
    if (!this.ready) this.reset(x, z, facing)
    const dt = clamp(delta, 0.001, 0.1)
    const dx = x - this.x,
      dz = z - this.z,
      moved = Math.hypot(dx, dz),
      now = moved / dt
    // Speeding up starts a walk at once, or her feet would glide first. Slowing down ends it.
    this.left = left
    this.lapse = dt
    this.now = now
    const walking = this.walking ? this.speed > 0.18 || now > this.speed : now > 0.04 && now > this.speed
    this.speed = this.fresh && moved ? now : damp(this.speed, now, 14, dt)
    this.tempo = this.fresh && moved ? now : damp(this.tempo, this.speed, this.speed > this.tempo ? 4 : 30, dt)
    this.x = x
    this.z = z
    this.height = damp(this.height, this.ground(x, z), 9, dt)
    const wanted = this.yaw + wrap((walking ? heading : facing) - this.yaw)
    if (moved > 1e-5) {
      // Turning back passes through the side instead of flipping over.
      const share = this.idle || this.fresh ? 1 : 1 - Math.exp(-dt * 14),
        was = Math.atan2(this.headX, this.headZ)
      this.headX += (dx / moved - this.headX) * share
      this.headZ += (dz / moved - this.headZ) * share
      const long = Math.hypot(this.headX, this.headZ)
      if (long > 0.05) {
        this.headX /= long
        this.headZ /= long
      } else [this.headX, this.headZ] = [Math.cos(this.yaw), -Math.sin(this.yaw)]
      const bend = share < 1 ? clamp(wrap(Math.atan2(this.headX, this.headZ) - was) / Math.max(moved, 0.004), -0.8, 0.8) : 0
      this.bending = damp(this.bending, bend * smoothstep(this.speed, 0.5, 1.5), 9, dt)
    }
    if (walking && !this.walking) this.start(wanted)
    // Stopping in mid-air: that foot sets out afresh for its place beside the other.
    if (!walking && this.walking) for (const foot of this.feet) if (foot.air) this.raise(foot)
    this.walking = walking
    if (moved > 0) this.fresh = false
    const long = this.length()
    this.amount = damp(this.amount, walking ? smoothstep(this.speed, 0.1, 1.3) : 0, walking ? 9 : 7, dt)

    if (walking) {
      const turned = Math.min(moved / (2 * long), (cadence / 2) * dt)
      // Faster than she can step, the ground slips by instead of stretching her legs.
      const slip = moved - turned * 2 * long
      if (slip > 1e-6)
        for (const foot of this.feet) {
          const share = slip / moved
          foot.x += dx * share
          foot.z += dz * share
          foot.from.x += dx * share
          foot.from.z += dz * share
        }
      this.phase = (this.phase + turned) % 1
      for (const foot of this.feet) this.stepAlong(foot, long, wanted, turned, dt)
    } else if (!this.idle) this.gather(wanted, dt)
    this.turnBody(wanted, dt)
    if (!this.idle) {
      this.carry(long, dt)
      for (const foot of this.feet) if (!foot.air) this.keep(foot, long, dt)
    }
  }
  /** One step at this speed. Slower means shorter as well as less often. */
  private length() {
    const { cruise, step } = this.stride
    const steady = clamp(step * (0.4 + (0.6 * this.tempo) / cruise), step * 0.4, step * 1.03)
    // A leg at full stretch, or a stop close by, asks for shorter steps.
    const short = Math.min(steady, step * (0.45 + this.left * 0.5)) * (1 - 0.4 * smoothstep(this.strain, 0.085, 0.14))
    // But never so short that her feet cannot keep up.
    return Math.min(Math.max(short, Math.max(this.speed, this.now) / (cadence - 0.05)), step * 1.03)
  }
  /** How far ahead of the body a foot lands. */
  private lead(long: number) {
    return long * 0.5 - 0.013
  }
  private start(wanted: number) {
    const [a, b] = this.feet
    let first = a.air ? a : b.air ? b : null
    if (!first) {
      // The foot that trails starts, or else the one on the side she turns to.
      const ahead = (a.x - b.x) * Math.sin(this.yaw) + (a.z - b.z) * Math.cos(this.yaw)
      first = Math.abs(ahead) > 0.06 ? (ahead < 0 ? a : b) : wanted - this.yaw > 0 ? a : b
    }
    this.phase = (STANCE - first.offset + 1) % 1
    if (this.fresh && this.speed > 1) {
      // Already on her way when she comes into view: join the walk in full stride.
      const long = this.length()
      this.yaw = wanted
      this.amount = 1
      this.extension = reach
      this.sink = 0.075
      for (const foot of this.feet) {
        const p = foot === first ? STANCE - 0.001 : 0.1
        this.follow(foot, p, long)
        foot.heading = wanted
        foot.y = this.level(foot.x, foot.z, wanted)
        foot.pitch = this.roll(p, 1)
        this.lift(foot)
      }
    }
    this.raise(first)
    this.idle = false
  }
  private raise(foot: Foot) {
    foot.air = true
    foot.loose = false
    foot.u = 0
    const { x, z, y, heading, pitch } = foot
    foot.from.x = x
    foot.from.z = z
    foot.from.y = y
    foot.from.heading = heading
    foot.from.pitch = pitch
    foot.to.x = foot.to.z = NaN
    foot.rise = 0
    this.lastMoved = foot.side
  }
  private land(foot: Foot) {
    foot.air = false
    foot.u = 0
    foot.x = foot.to.x
    foot.z = foot.to.z
    foot.heading = foot.to.heading
    foot.y = this.level(foot.x, foot.z, foot.heading)
    foot.give = Math.max(angles.twist, Math.abs(this.yaw - foot.heading) + 0.02)
  }
  /** Where a planted foot would be if it only moved with the cycle. */
  private follow(foot: Foot, p: number, long: number) {
    const ahead = this.lead(long) - p * 2 * long
    foot.x = this.x + this.headX * ahead + this.headZ * 0.055 * foot.side
    foot.z = this.z + this.headZ * ahead - this.headX * 0.055 * foot.side
  }
  /** Heel first, flat, then up onto the toes. */
  private roll(p: number, size: number) {
    if (p < 0.12) return angles.strike * (1 - ease(p / 0.12)) * size
    if (p < 0.37) return 0
    const t = Math.min(1, (p - 0.37) / (STANCE - 0.37))
    return angles.push * t ** 1.7 * size
  }
  private stepAlong(foot: Foot, long: number, wanted: number, turned: number, dt: number) {
    const p = (this.phase + foot.offset) % 1
    const size = clamp(long / this.stride.step, 0.4, 1) * lerp(0.6, 1, this.amount)
    if (!foot.air && p >= STANCE && p < STANCE + turned + 0.02) {
      foot.pitch = this.roll(STANCE, size)
      this.raise(foot)
    }
    if (foot.air) {
      const landed = p < STANCE
      foot.u = landed ? 1 : (p - STANCE) / (1 - STANCE)
      // Aim for the spot that will be right by the time the body gets there.
      const left = Math.min((landed ? -p : 1 - p) * 2 * long + this.lead(long), this.left)
      const other = this.feet[foot.side > 0 ? 1 : 0]
      // On a bend the foot already points the way the body will face over it.
      const heading = other.heading + clamp(wanted + this.bending * (left + 0.1) - other.heading, -angles.pivot, angles.pivot)
      const course = Math.atan2(this.headX, this.headZ) + this.bending * left * 0.55
      this.swing(
        foot,
        this.x + Math.sin(course) * left + Math.cos(heading) * 0.055 * foot.side,
        this.z + Math.cos(course) * left - Math.sin(heading) * 0.055 * foot.side,
        heading,
        angles.strike * size,
        0.034,
        dt,
      )
      if (!landed) return
      this.land(foot)
    }
    foot.pitch = this.roll(p, size)
    this.lift(foot)
  }
  /** Carries a foot through the air. The lowest edge of its sole always clears the ground. */
  private swing(foot: Foot, x: number, z: number, heading: number, strike: number, rise: number, dt: number) {
    const { from, to, u } = foot
    const first = Number.isNaN(to.x)
    if (first) {
      to.x = x
      to.z = z
      to.heading = heading
    }
    to.x = damp(to.x, x, 26, dt)
    to.z = damp(to.z, z, 26, dt)
    to.heading = damp(to.heading, heading, 26, dt)
    const t = fling(u)
    foot.x = lerp(from.x, to.x, t)
    foot.z = lerp(from.z, to.z, t)
    foot.heading = lerp(from.heading, to.heading, t)
    foot.pitch = lerp(from.pitch * (1 - ease(Math.min(1, u / 0.62))), strike, ease(clamp((u - 0.5) / 0.5, 0, 1)))
    const end = this.level(to.x, to.z, to.heading)
    to.y = first ? end : damp(to.y, end, 22, dt)
    // Look along the way for a step to clear.
    let high = rise
    for (let i = 0.2; i < 0.95; i += 0.15) {
      const way = fling(i)
      const level = this.level(lerp(from.x, to.x, way), lerp(from.z, to.z, way), to.heading)
      high = Math.max(high, (level + 0.012 - lerp(from.y, to.y, way)) / Math.sin(Math.PI * i))
    }
    foot.rise = first ? high : damp(foot.rise, high, 22, dt)
    foot.y = lerp(from.y, to.y, t) + Math.sin(Math.PI * u) * foot.rise
    this.lift(foot)
  }
  /** Standing still: finish the step, then small steps until both feet are home. */
  private gather(wanted: number, dt: number) {
    let busy = false
    for (const foot of this.feet) {
      if (foot.air) {
        busy = true
        foot.u = Math.min(1, foot.u + dt / 0.34)
        this.home(foot, wanted)
        this.swing(foot, spot.x, spot.z, spot.heading, 0, 0.028, dt)
        if (foot.u < 1) continue
        this.land(foot)
        busy = false
      }
      // A heel comes down again only if the leg is long enough.
      if (this.strain < 0.07) foot.pitch = damp(foot.pitch, 0, 12, dt)
      this.lift(foot)
    }
    if (busy) return
    const settled = this.feet.every((f) => {
      this.home(f, wanted)
      return Math.hypot(f.x - spot.x, f.z - spot.z) < 0.006 && Math.abs(f.heading - wanted) < 0.03
    })
    if (settled) {
      const still = Math.abs(wanted - this.yaw) < 0.01 && this.sink < 0.0015 && this.amount < 0.01 && Math.abs(this.sway) < 0.001
      this.idle = still && this.feet.every((f) => Math.abs(f.pitch) < 0.01)
      return
    }
    // Alternate, starting with a foot left far behind or the one on the side she turns to.
    const [a, b] = this.feet,
      turning = wanted - this.yaw
    let next = this.lastMoved > 0 ? b : a
    const farA = Math.hypot(a.x - this.x, a.z - this.z),
      farB = Math.hypot(b.x - this.x, b.z - this.z)
    if (Math.max(farA, farB) > 0.2) next = farA > farB ? a : b
    else if (Math.abs(turning) > 0.5 && Math.abs(a.heading - b.heading) < 0.2) next = turning > 0 ? a : b
    this.home(next, wanted)
    if (Math.hypot(next.x - spot.x, next.z - spot.z) < 0.006 && Math.abs(next.heading - spot.heading) < 0.03)
      next = this.feet[next.side > 0 ? 1 : 0]
    this.raise(next)
  }
  /** The place beside the other foot where this one belongs. */
  private home(foot: Foot, wanted: number) {
    const other = this.feet[foot.side > 0 ? 1 : 0]
    spot.heading = other.heading + clamp(wanted - other.heading, -angles.pivot, angles.pivot)
    spot.x = this.x + Math.cos(spot.heading) * rest * foot.side
    spot.z = this.z - Math.sin(spot.heading) * rest * foot.side
  }
  /** The body only turns as far as the feet on the ground allow. */
  private turnBody(wanted: number, dt: number) {
    const from = this.yaw
    let goal = wanted
    for (const foot of this.feet)
      if (!foot.air && !foot.loose && !this.idle) goal = clamp(goal, foot.heading - foot.give, foot.heading + foot.give)
    const most = (this.walking ? 7 : 4.2 - 3 * smoothstep(this.strain, 0.05, 0.1)) * dt
    this.yaw = from + clamp((goal - from) * (1 - Math.exp(-dt * 9)), -most, most)
    if (this.idle && Math.abs(wanted - from) > 0.01) {
      // Asked to face another way while standing: step round.
      this.yaw = from
      this.idle = false
    }
  }
  /** Rise and fall, sway and turn of the hips, then as low as the legs need. */
  private carry(long: number, dt: number) {
    const k = this.amount,
      size = k * clamp(long / this.stride.step, 0, 1) ** 2
    const s = Math.sin(TAU * (this.phase - 0.05))
    this.sway = damp(this.sway, 0.02 * s * k, 24, dt)
    this.pelvisYaw = -angles.pelvis * Math.cos(TAU * this.phase) * k
    this.torsoYaw = angles.torso * Math.cos(TAU * this.phase) * k
    this.extension = damp(this.extension, this.walking || this.feet.some((f) => f.air) ? reach : 1, 14, dt)
    const low = size * (0.044 + 0.022 * Math.cos(2 * TAU * (this.phase - 0.05)))
    let sink = damp(this.sink, low, 32, dt)
    this.setPelvis()
    let strain = 0
    for (const foot of this.feet) {
      const need = this.shortfall(foot)
      sink = Math.max(sink, need)
      if (!foot.air) strain = Math.max(strain, need)
      foot.give = clamp(Math.abs(this.yaw - foot.heading) + 0.02, angles.twist, foot.give)
    }
    this.strain = strain
    this.sink = Math.min(sink, 0.17)
  }
  private setPelvis() {
    turn.setFromEuler(euler.set(0, this.pelvisYaw, angles.drop * Math.sin(TAU * (this.phase - 0.05)) * this.amount, 'YXZ'))
  }
  /** Metres the pelvis must sink for this ankle to be within reach. */
  private shortfall(foot: Foot) {
    this.local(foot, aim)
    hipAt.set(foot.side * body.hip[0], 0, 0).applyQuaternion(turn)
    hipAt.x += this.sway / unit
    hipAt.y += body.hip[1]
    const far = (leg / unit) * this.extension,
      flat = Math.hypot(aim.x - hipAt.x, aim.z - hipAt.z)
    return (hipAt.y - aim.y - Math.sqrt(Math.max(0, far * far - flat * flat))) * unit
  }
  /** A planted foot stays put, unless the leg cannot reach it or the body has turned away. */
  private keep(foot: Foot, long: number, dt: number) {
    if (!foot.loose) {
      this.setPelvis()
      foot.loose = this.shortfall(foot) > 0.172 || Math.abs(this.yaw - foot.heading) > foot.give + 0.05 || (this.walking && this.speed > 3.6)
      if (!foot.loose) return
    }
    const { x, z } = foot
    if (this.walking) this.follow(foot, Math.min((this.phase + foot.offset) % 1, STANCE), long)
    else {
      this.home(foot, this.yaw)
      foot.x = spot.x
      foot.z = spot.z
    }
    // About 0.15 s to let go.
    foot.x = damp(x, foot.x, 20, dt)
    foot.z = damp(z, foot.z, 20, dt)
    foot.heading = damp(foot.heading, clamp(foot.heading, this.yaw - angles.twist, this.yaw + angles.twist), 20, dt)
    foot.y = this.level(foot.x, foot.z, foot.heading)
    this.lift(foot)
  }
  /** Highest ground under the sole. */
  private level(x: number, z: number, heading: number) {
    const fx = Math.sin(heading),
      fz = Math.cos(heading)
    return Math.max(
      this.ground(x + fx * sole.heel, z + fz * sole.heel),
      this.ground(x, z),
      this.ground(x + fx * sole.toe, z + fz * sole.toe),
    )
  }
  /** The ankle above a foot that rolls over its heel or its toes. */
  private lift(foot: Foot) {
    const edge = foot.pitch > 0 ? sole.toe : sole.heel,
      s = Math.sin(foot.pitch),
      c = Math.cos(foot.pitch)
    const ahead = edge + sole.up * s - edge * c
    foot.ankle.set(foot.x + Math.sin(foot.heading) * ahead, foot.y + sole.up * c + edge * s, foot.z + Math.cos(foot.heading) * ahead)
  }
  /** The ankle as the character sees it. */
  private local(foot: Foot, out: T.Vector3) {
    const x = foot.ankle.x - this.x,
      z = foot.ankle.z - this.z,
      s = Math.sin(this.yaw),
      c = Math.cos(this.yaw)
    out.set((x * c - z * s) / unit, (foot.ankle.y - this.height) / unit + body.sole, (x * s + z * c) / unit)
  }
  /** Writes the pose on top of whatever the mixer has just shown. */
  solve() {
    if (this.joints.size < names.length) return
    this.restore()
    if (this.idle) {
      this.follows = false
      return
    }
    this.dirty = true
    for (const joint of this.joints.values()) {
      joint.turn.copy(joint.node.quaternion)
      joint.at.copy(joint.node.position)
    }
    const node = (name: Name) => this.joints.get(name)!.node
    const k = this.amount,
      s = Math.sin(TAU * (this.phase - 0.05)),
      dx = this.sway / unit,
      dy = -this.sink / unit
    const pelvis = node('Pelvis'),
      torso = node('Torso')
    this.setPelvis()
    pelvis.quaternion.copy(turn)
    pelvis.position.x += dx
    pelvis.position.y += dy
    torso.position.x += dx
    torso.position.y += dy
    const tilt = -angles.tilt * s * k
    torso.quaternion.multiply(turn.setFromEuler(euler.set(0, this.torsoYaw, tilt, 'YXZ')))
    node('Head').quaternion.premultiply(turn.setFromEuler(euler.set(0, -this.torsoYaw * 0.75, -tilt * 0.75, 'YXZ')))
    for (const foot of this.feet) {
      this.bend(foot, pelvis)
      // The arm goes with the opposite leg, and the elbow a moment later.
      const R = foot.side > 0,
        beat = TAU * (this.phase + foot.offset)
      const forward = -Math.cos(beat - 0.12),
        late = -Math.cos(beat - 0.6)
      node(R ? 'UpperR' : 'UpperL').quaternion.premultiply(turn.setFromAxisAngle(xAxis, (-forward * angles.arm - 0.02) * k))
      node(R ? 'ForeR' : 'ForeL').quaternion.premultiply(turn.setFromAxisAngle(xAxis, -(0.5 + 0.5 * late) * angles.elbow * k))
    }
    // Sudden changes of course pass quickly, but never within a single frame.
    const most = degToRad(810) * this.lapse
    let held = false
    for (const name of limbs) {
      const { node, shown } = this.joints.get(name)!
      const change = shown.angleTo(node.quaternion)
      if (this.follows && change > most) {
        node.quaternion.copy(shown.slerp(node.quaternion, most / change))
        held = true
      }
      shown.copy(node.quaternion)
    }
    this.follows = true
    // The dress hangs from the knee and only partly follows the shin.
    for (let i = 0; i < 2; i++) node(i ? 'HemR' : 'HemL').quaternion.identity().slerp(turn.copy(node(i ? 'KneeR' : 'KneeL').quaternion).invert(), 0.27)
    if (!held) return
    // A leg that could not keep up must not reach through the pavement.
    let under = 0
    for (const foot of this.feet) under = Math.max(under, this.depth(foot, pelvis))
    pelvis.position.y += under
    torso.position.y += under
  }
  /** How far the sole, as posed, is below the ground, in the model's own units. */
  private depth(foot: Foot, pelvis: T.Object3D) {
    const R = foot.side > 0
    const hip = this.joints.get(R ? 'HipR' : 'HipL')!.node,
      knee = this.joints.get(R ? 'KneeR' : 'KneeL')!.node,
      ankle = this.joints.get(R ? 'AnkleR' : 'AnkleL')!.node
    let deepest = 0
    for (let edge = 0; edge < 2; edge++) {
      aim.set(0, -body.ankle, (edge ? sole.toe : sole.heel) / unit)
      aim.applyQuaternion(ankle.quaternion).add(ankle.position)
      aim.applyQuaternion(knee.quaternion).add(knee.position)
      aim.applyQuaternion(hip.quaternion).add(hip.position)
      aim.applyQuaternion(pelvis.quaternion).add(pelvis.position)
      deepest = Math.max(deepest, (foot.y - this.height) / unit + body.sole - aim.y)
    }
    return deepest
  }
  /** Two bones and an ankle. The knee always bends forward. */
  private bend(foot: Foot, pelvis: T.Object3D) {
    const R = foot.side > 0
    const hip = this.joints.get(R ? 'HipR' : 'HipL')!.node,
      knee = this.joints.get(R ? 'KneeR' : 'KneeL')!.node,
      ankle = this.joints.get(R ? 'AnkleR' : 'AnkleL')!.node
    const { thigh, shin } = body
    this.local(foot, aim)
    hipAt.copy(hip.position).applyQuaternion(pelvis.quaternion).add(pelvis.position)
    aim.sub(hipAt)
    const far = clamp(aim.length(), 0.5, (thigh + shin) * this.extension)
    const bent = Math.acos(clamp((far * far - thigh * thigh - shin * shin) / (2 * thigh * shin), -1, 1))
    const lean = Math.atan2(shin * Math.sin(bent), thigh + shin * Math.cos(bent))
    const points = foot.heading - this.yaw
    front.set(Math.sin(points * 0.6), 0, Math.cos(points * 0.6))
    aim.normalize()
    right.crossVectors(front, aim).normalize()
    up.copy(aim).negate()
    front.crossVectors(right, up)
    thighTurn.setFromRotationMatrix(basis.makeBasis(right, up, front)).multiply(turn.setFromAxisAngle(xAxis, -lean))
    hip.quaternion.copy(hold.copy(pelvis.quaternion).invert()).multiply(thighTurn)
    knee.quaternion.setFromAxisAngle(xAxis, bent)
    thighTurn.multiply(knee.quaternion)
    ankle.quaternion.copy(thighTurn).invert().multiply(turn.setFromEuler(euler.set(foot.pitch, points, 0, 'YXZ')))
  }
}
const spot = { x: 0, z: 0, heading: 0 }
