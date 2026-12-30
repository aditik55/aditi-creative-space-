// Proves that Aditi walks instead of gliding: every neighbouring route and the walk
// through her door, at 30, 60 and 120 frames a second, measured on the finished pose.
import * as T from 'three'
import { registerHooks } from 'node:module'
import { strict as assert } from 'node:assert'
import { motion } from './motion.mjs'
import { Cast } from '../src/lib/cast.ts'
import { Walker, body } from '../src/lib/gait.ts'
// The page's own files leave the .ts off their imports.
registerHooks({
  resolve: (name, context, next) => next(/^\.\.?\//.test(name) && !/\.\w+$/.test(name) ? name + '.ts' : name, context),
})
const { along, last, legBetween, legFrom, places } = await import('../src/scenes/paris/plan.ts')
const { pace, stroll } = await import('../src/hooks/useRoute.ts')
const { entering, ground, step } = await import('../src/scenes/paris/path.ts')

const deg = 180 / Math.PI
const wrap = (a) => T.MathUtils.euclideanModulo(a + Math.PI, Math.PI * 2) - Math.PI
/** The same skeleton as the model, without its skin. */
function skeleton() {
  const actor = new T.Group(),
    root = new T.Group()
  root.scale.setScalar(body.scale)
  actor.add(root)
  const joint = (parent, name, ...at) => {
    const o = new T.Group()
    o.name = name
    o.position.set(...at)
    parent.add(o)
    return o
  }
  const torso = joint(root, 'Torso', 0, 0, 0),
    pelvis = joint(root, 'Pelvis', 0, body.hip[1], 0),
    head = joint(torso, 'Head', 0, 1.41, -0.03)
  joint(head, 'Eyes', 0, 0.24, 0.03)
  joint(head, 'Smile', 0, 0.06, 0.03)
  for (const [side, s] of [['R', 1], ['L', -1]]) {
    const fore = joint(joint(torso, 'Upper' + side, s * 0.272, 1.166, -0.012), 'Fore' + side, 0, -0.49, 0)
    joint(fore, 'Hand' + side, 0, -0.465, 0)
    const knee = joint(joint(pelvis, 'Hip' + side, s * body.hip[0], 0, 0), 'Knee' + side, 0, -body.thigh, 0)
    joint(knee, 'Ankle' + side, 0, -body.shin, 0)
    joint(knee, 'Hem' + side, 0, 0, 0)
  }
  return { actor, root }
}
const joints = ['Pelvis', 'Torso', 'Head', 'HipR', 'KneeR', 'AnkleR', 'HipL', 'KneeL', 'AnkleL', 'UpperR', 'ForeR', 'UpperL', 'ForeL', 'HemR', 'HemL']
const heel = new T.Vector3(0, -body.ankle, -0.068 / body.scale),
  toe = new T.Vector3(0, -body.ankle, 0.166 / body.scale)

/** Plays a journey the way Paris.tsx does. `at(t)` says where the route is. */
export function play(at, seconds, fps, { rest = 3.4, watch } = {}) {
  const { actor, root } = skeleton()
  const cast = new Cast(new T.AnimationMixer(root), motion())
  const walker = new Walker(pace, ground)
  walker.attach(root)
  const nodes = Object.fromEntries(joints.map((n) => [n, root.getObjectByName(n)]))
  const seen = { slide: 0, slideFast: 0, deep: 0, float: 0, jump: 0, jumpAt: '', bend: 0, backward: 0, order: [], lengths: [], bad: 0, opposed: 0, ends: 0, rise: [], top: 0, turns: 0, sink: 0, spin: 0 }
  const track = {}, before = {}, past = { x: 0, z: 0 }
  let gait = 'stand', cuts = 0, quiet = 0, settling = 0, even = 0
  const p = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler()
  cast.pose(['SmileBlink', 'StandingIdle'])
  cast.settle()
  const dt = 1 / fps
  for (let i = 0; i <= (seconds + rest) * fps; i++) {
    const t = i * dt
    const here = at(Math.min(t, seconds))
    // Aditi.tsx
    walker.restore()
    cast.update(dt)
    // Paris.tsx
    const elsewhere = i === 0 || (here.cuts ?? 0) !== cuts
    // A cut is a new picture: joints may differ from the one before it.
    settling = elsewhere ? 2 : settling - 1
    if (elsewhere) {
      seen.order.push({ side: '', walking: true })
      track.airR = track.airL = false
    }
    cuts = here.cuts ?? 0
    if (elsewhere) walker.reset(here.x, here.z, gait === 'walk' ? here.heading : here.facing)
    else {
      walker.update(here.x, here.z, here.heading, here.facing, dt, here.left)
      const next = walker.walking ? 'walk' : 'stand'
      if (next !== gait) cast.pose(next === 'walk' ? ['SmileBlink', 'Walk'] : ['SmileBlink', 'StandingIdle'])
      gait = next
    }
    actor.position.set(here.x, 1.016 + walker.height, here.z)
    actor.rotation.y = walker.yaw
    walker.solve()
    actor.updateMatrixWorld(true)

    // Beyond a walk: impatient scrubbing outruns the fastest steps she can take.
    const fast = Math.max(walker.speed, elsewhere ? 0 : Math.hypot(here.x - past.x, here.z - past.z) * fps) > 3.05
    past.x = here.x
    past.z = here.z
    seen.top = Math.max(seen.top, walker.speed)
    // Steady: full speed, and long enough for her steps to have reached their length.
    even = Math.abs(walker.speed - pace.cruise) < 0.05 ? even + dt : 0
    let down = 0
    for (const [n, foot] of walker.feet.entries()) {
      const side = n ? 'L' : 'R', ankle = nodes['Ankle' + side]
      if (!foot.air) down++
      for (const [name, spot] of [['heel', heel], ['toe', toe]]) {
        ankle.localToWorld(p.copy(spot))
        const high = p.y - ground(p.x, p.z), key = side + name
        if (![p.x, p.y, p.z].every(Number.isFinite)) seen.bad++
        if (high < -seen.deep && !elsewhere) seen.deep = -high
        // Touching: this edge carries weight. It must stay where it came down.
        const touching = !foot.air && !elsewhere && p.y - foot.y < 0.004
        if (touching) {
          track[key] ??= p.clone()
          const off = Math.hypot(p.x - track[key].x, p.z - track[key].z)
          if (fast || foot.loose) seen.slideFast = Math.max(seen.slideFast, off)
          else if (off > seen.slide) [seen.slide, seen.slideAt] = [off, `${key} at ${t.toFixed(2)} s`]
        } else delete track[key]
      }
      // A new footprint
      const was = track['air' + side]
      if (was && !foot.air) {
        const other = walker.feet[1 - n]
        seen.order.push({ side, t, walking: gait === 'walk' })
        const long = (foot.x - other.x) * Math.sin(walker.yaw) + (foot.z - other.z) * Math.cos(walker.yaw)
        const steady = even > 1 && (here.left ?? 9) > 1.5 && Math.abs(wrap(foot.heading - other.heading)) < 0.05 && walker.amount > 0.97
        seen.lengths.push({ side, long, steady, t })
        if (steady) {
          seen.ends++
          if (walker.pelvisYaw * walker.torsoYaw < 0) seen.opposed++
        }
      }
      track['air' + side] = foot.air
      const knee = nodes['Knee' + side]
      e.setFromQuaternion(knee.quaternion, 'XYZ')
      seen.bend = Math.max(seen.bend, e.x)
      seen.backward = Math.min(seen.backward, e.x)
    }
    if (gait === 'walk' && !down) seen.float++
    if (gait === "walk" && walker.amount > 0.97 && Math.abs(walker.speed - pace.cruise) < 0.05) seen.rise.push(walker.sink)
    if (walker.sink > seen.sink) seen.sinkAt = t.toFixed(2)
    seen.sink = Math.max(seen.sink, walker.sink)
    for (const n of joints) {
      q.copy(nodes[n].quaternion)
      if (![q.x, q.y, q.z, q.w].every(Number.isFinite)) seen.bad++
      const old = before[n]
      if (old && settling <= 0) {
        const a = old.angleTo(q) * deg
        if (a > seen.jump) [seen.jump, seen.jumpAt] = [a, `${n} at ${t.toFixed(2)} s`]
      }
      before[n] = (old ?? new T.Quaternion()).copy(q)
    }
    watch?.({ t, walker, nodes, actor, gait })
    if (t > seconds) {
      if (walker.idle) quiet ||= t - seconds
    }
  }
  seen.quiet = quiet
  // A clean standing pose: straight legs, flat feet, turned to the visitor.
  const lastFacing = at(seconds).facing
  seen.clean = walker.idle && Math.abs(wrap(walker.yaw - lastFacing)) < 0.03 && ['HipR', 'HipL', 'KneeR', 'KneeL', 'AnkleR', 'AnkleL', 'Pelvis'].every((n) => nodes[n].quaternion.angleTo(new T.Quaternion()) < 0.01)
  return seen
}
const facing = (stop) => (stop ? places[stop].turn : 0)
/** A walk from stop to stop, like go() in useRoute.ts. */
export function trip(from, to) {
  const leg = legBetween(from, to)
  const spot = (s, cuts) => {
    const near = leg.length - s < s ? to : from
    return { ...along(leg, s), facing: facing(near), cuts, left: leg.length - s }
  }
  if (leg.length <= pace.longest) {
    const { duration, ease } = stroll(leg.length)
    return { seconds: 0.4 + duration, at: (t) => spot(leg.length * (t < 0.4 ? 0 : ease(Math.min(1, (t - 0.4) / duration))), 0) }
  }
  const a = stroll(pace.leaving, true, false), b = stroll(pace.arriving, false, true)
  return {
    seconds: 0.4 + a.duration + b.duration,
    at: (t) => {
      const u = t - 0.4
      if (u <= 0) return spot(0, 0)
      if (u < a.duration) return spot(pace.leaving * a.ease(u / a.duration), 0)
      return spot(leg.length - pace.arriving * (1 - b.ease(Math.min(1, (u - a.duration) / b.duration))), 1)
    },
  }
}
export function door() {
  const leg = legBetween(last - 1, last), route = { leg, s: leg.length }
  return { seconds: entering.to * entering.seconds, at: (t) => ({ ...step(route, Math.max(1e-6, t / entering.seconds)), facing: places[last].turn }) }
}
const problems = []
const expect = (ok, what) => ok || problems.push(what)
const worst = { slide: 0, deep: 0, jump: 0, bend: 0, quiet: 0 }
function judge(name, fps, seen, { ends = true } = {}) {
  const at = `${name} at ${fps} fps: `
  expect(!seen.bad, at + 'broken numbers')
  expect(seen.slide < 0.01, at + `a planted foot slid ${(seen.slide * 100).toFixed(1)} cm (${seen.slideAt})`)
  expect(seen.deep < 0.01, at + `a foot sank ${(seen.deep * 100).toFixed(1)} cm into the ground`)
  expect(!seen.float, at + `both feet left the ground for ${seen.float} frames`)
  expect(seen.backward > -0.001, at + 'a knee bent backward')
  if (fps === 60) expect(seen.jump < 15, at + `a joint jumped ${seen.jump.toFixed(1)}° (${seen.jumpAt})`)
  const strides = seen.order.filter((o) => o.walking)
  expect(strides.every((o, i) => !i || o.side !== strides[i - 1].side), at + 'two steps with the same foot')
  expect(seen.opposed === seen.ends, at + 'hips and shoulders turned the same way')
  const steady = seen.lengths.filter((l) => l.steady)
  for (let i = 1; i < steady.length; i++)
    if (steady[i].t - steady[i - 1].t < 0.6) expect(Math.abs(steady[i].long / steady[i - 1].long - 1) < 0.05, at + `steps of ${steady[i - 1].long.toFixed(3)} and ${steady[i].long.toFixed(3)} m`)
  if (ends) expect(seen.clean, at + 'did not end in a clean standing pose')
  for (const k in worst) worst[k] = Math.max(worst[k], seen[k])
  return seen
}
if (process.argv[1].endsWith('gait-check.mjs')) {
  const talk = process.argv.includes('--all')
  for (const fps of [30, 60, 120]) {
    const report = (name, seen) =>
      talk && console.log(fps, name.padEnd(12), `slide ${(seen.slide * 100).toFixed(2)} cm, deep ${(seen.deep * 100).toFixed(2)}, jump ${seen.jump.toFixed(1)}° ${seen.jumpAt}, knee ${(seen.bend * deg).toFixed(0)}°, top ${seen.top.toFixed(2)} m/s, hips ${((Math.max(...seen.rise) - Math.min(...seen.rise)) * 100).toFixed(1)} cm, sink ${(seen.sink * 100).toFixed(1)} at ${seen.sinkAt}, steps ${seen.order.length - 1}, settles ${seen.quiet.toFixed(2)} s`)
    for (let i = 0; i < last; i++) for (const [a, b] of [[i, i + 1], [i + 1, i]]) {
      const { at, seconds } = trip(a, b)
      report(`${a} > ${b}`, judge(`${places[a].nav} to ${places[b].nav}`, fps, play(at, seconds, fps)))
    }
    const { at, seconds } = door()
    report('door', judge('The front door', fps, play(at, seconds, fps, { rest: 0 }), { ends: false }))
    // Interruptions: a change of mind, an abrupt halt, a jump and scrubbing to and fro.
    const first = legBetween(1, 2), half = stroll(first.length)
    const turnAt = 0.4 + half.duration * 0.45, s = first.length * half.ease(0.45), back = legFrom(first, s, 1), again = stroll(back.length)
    report('change', judge('A change of mind', fps, play((t) => {
      if (t < turnAt) return { ...along(first, t < 0.4 ? 0 : first.length * half.ease((t - 0.4) / half.duration)), facing: facing(1) }
      const way = back.length * again.ease(Math.min(1, (t - turnAt) / again.duration))
      return { ...along(back, way), facing: facing(1), left: back.length - way }
    }, turnAt + again.duration, fps)))
    for (const cut of [0.21, 0.35, 0.48, 0.6]) {
      const halt = 0.4 + half.duration * cut
      report('halt ' + cut, judge('An abrupt halt', fps, play((t) => ({ ...along(first, t < 0.4 ? 0 : first.length * half.ease(Math.min(cut, (t - 0.4) / half.duration))), facing: 0.4 }), halt, fps)))
    }
    report('jump', judge('A jump', fps, play((t) => (t < 2 ? { ...along(first, t < 0.4 ? 0 : first.length * half.ease((t - 0.4) / half.duration)), facing: 0, cuts: 0 } : { x: 20, z: 12, heading: 0, facing: 1, cuts: 1 }), 2.2, fps)))
    let flip = 1, held = 0
    report('scrub', judge('Scrolling to and fro', fps, play((t) => {
      const s = first.length * (0.5 - 0.5 * Math.cos(Math.min(t, 4.2) * 1.5))
      if (Math.abs(s - held) > 1e-6) flip = Math.sign(s - held)
      held = s
      const spot = along(first, s)
      return { ...spot, heading: spot.heading + (flip < 0 ? Math.PI : 0), facing: facing(1) }
    }, 4.2, fps)))
  }
  if (problems.length) console.error([...new Set(problems)].join('\n'))
  assert.equal(problems.length, 0)
  console.log(`Gait passed. Worst planted foot: ${(worst.slide * 1000).toFixed(1)} mm. Largest joint step: ${worst.jump.toFixed(1)}°. Deepest knee: ${(worst.bend * deg).toFixed(0)}°. Longest settling: ${worst.quiet.toFixed(1)} s.`)
}
