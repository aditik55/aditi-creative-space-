// Interrupted poses must never drop Aditi back into the seated bind pose.
import * as T from 'three'
import { strict as assert } from 'node:assert'
import { motion } from './motion.mjs'
import { Cast } from '../src/lib/cast.ts'
const rig = new T.Group()
for (const name of ['Torso', 'Head', 'Eyes', 'Smile', 'UpperL', 'UpperR', 'ForeL', 'ForeR', 'HandL', 'HandR', 'HipL', 'HipR', 'KneeL', 'KneeR', 'Pelvis', 'AnkleL', 'AnkleR']) {
  const joint = new T.Group()
  joint.name = name
  if (name.startsWith('Hip')) joint.rotation.x = -1.55
  rig.add(joint)
}
const cast = new Cast(new T.AnimationMixer(rig), motion())
const hip = rig.getObjectByName('HipR')
cast.pose(['SmileBlink', 'StandingIdle'])
cast.settle()
let lowest = 0
const run = (seconds) => {
  for (let t = 0; t < seconds; t += 1 / 60) {
    cast.update(1 / 60)
    lowest = Math.min(lowest, hip.rotation.x)
  }
}
run(0.5)
for (const pause of [0.05, 0.1, 0.14, 0.02, 0.2, 0.08, 0.3]) {
  cast.pose(['SmileBlink', 'Walk'])
  run(pause)
  cast.pose(['SmileBlink', 'StandingIdle'])
  run(pause / 2)
}
run(1)
assert.ok(Math.abs(hip.rotation.x) < 0.02, 'Not standing after an interrupted walk: ' + hip.rotation.x)
assert.ok(lowest > -0.7, 'Sank toward the seated pose: ' + lowest)
console.log('Pose blending passed')
