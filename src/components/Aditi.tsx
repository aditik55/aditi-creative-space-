import { useGLTF } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useEffect, useLayoutEffect, useRef } from 'react'
import * as T from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { Cast } from '../lib/cast'
import type { Walker } from '../lib/gait'
import { fuse } from '../lib/model'

type Pose = 'sit' | 'monitor' | 'walk' | 'stand'
const poses: Record<Pose, string[]> = {
  sit: ['SeatedIdle', 'Wave', 'LookAtVisitor'],
  monitor: ['SeatedIdle', 'Monitor'],
  stand: ['StandingIdle', 'ArmAtRest'],
  walk: ['Walk'],
}
// Split the waving arm out of the standing pose so a greeting can replace it
// without the two clips averaging each other.
function prepareClips(clips: T.AnimationClip[]) {
  const arm = /^(Upper|Fore|Hand)R\./
  return clips.flatMap((clip) => {
    if (clip.name !== 'StandingIdle') return [clip]
    return [
      new T.AnimationClip('StandingIdle', clip.duration, clip.tracks.filter((t) => !arm.test(t.name))),
      new T.AnimationClip('ArmAtRest', clip.duration, clip.tracks.filter((t) => arm.test(t.name))),
    ]
  })
}

// The model stores a mesh per colour per joint. Merging them inside each joint
// keeps every animated part while cutting most of the character's draw calls.
let merged: T.Object3D | undefined
const skin = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.46 })
function assemble(scene: T.Object3D) {
  if (merged) return merged
  const root = clone(scene)
  const names = /^(Torso|Pelvis|Head|Eyes|Smile|(Upper|Fore|Hand|Hip|Knee|Ankle|Hem)[LR])$/
  const joints: T.Group[] = []
  root.traverse((o) => {
    if (names.test(o.name)) joints.push(o as T.Group)
  })
  for (const joint of joints) fuse(joint, skin, joint, (o) => names.test(o.name) || o instanceof T.SkinnedMesh)
  return (merged = root)
}

type AditiProps = { pose?: Pose; greeting?: number; walker?: Walker; casts?: boolean }
export function Aditi({ pose = 'sit', greeting = 0, walker, casts = true }: AditiProps) {
  const { scene, animations } = useGLTF('/models/aditi.glb')
  const actor = useMemo(() => {
    const root = clone(assemble(scene))
    root.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      o.receiveShadow = true
      // The painted eyes and smile lie flat on the face, so they cast nothing.
      // The city draws its shadows only once, so there she brings a moving one of her own.
      o.castShadow = casts && !(o.material as T.Material).transparent
      // The dress moves with the skeleton, away from its stored bounds.
      if (o instanceof T.SkinnedMesh) o.frustumCulled = false
    })
    return root
  }, [scene, casts])
  const cast = useMemo(
    () => new Cast(new T.AnimationMixer(actor), prepareClips(animations)),
    [actor, animations],
  )
  const invalidate = useThree((s) => s.invalidate)
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const head = useMemo(() => {
    const node = actor.getObjectByName('Head')
    return node && { node, base: node.quaternion.clone(), yaw: 0, pitch: 0 }
  }, [actor])
  const greeted = useRef(greeting)

  useLayoutEffect(() => walker?.attach(actor), [walker, actor])

  const fresh = useRef(true)
  useEffect(() => {
    const monitor = cast.get('Monitor')
    monitor.setLoop(T.LoopOnce, 1)
    monitor.clampWhenFinished = true
    cast.get('Wave').setLoop(T.LoopRepeat, Infinity)
    cast.pose(['SmileBlink', ...poses[pose]])
    if (fresh.current || reduced) cast.settle(reduced ? 0.4 : undefined)
    fresh.current = false
    if (reduced) invalidate()
  }, [pose, cast, reduced, invalidate])

  // Greet after settling at a stop, and again whenever a visitor taps Aditi.
  useEffect(() => {
    if (pose !== 'stand' || reduced) return
    const tapped = greeting !== greeted.current
    greeted.current = greeting
    const wave = cast.get('Wave')
    const settle = (event: { action: T.AnimationAction }) => {
      if (event.action !== wave) return
      cast.aim('Wave', 0)
      cast.aim('ArmAtRest', 1)
    }
    const timer = setTimeout(
      () => {
        wave.setLoop(T.LoopOnce, 1)
        wave.clampWhenFinished = true
        wave.timeScale = 1.35
        cast.aim('Wave', 1, true)
        cast.aim('ArmAtRest', 0)
      },
      tapped ? 0 : 420,
    )
    cast.mixer.addEventListener('finished', settle)
    return () => {
      clearTimeout(timer)
      cast.mixer.removeEventListener('finished', settle)
    }
  }, [pose, greeting, cast, reduced])

  useEffect(
    () => () => {
      cast.mixer.stopAllAction()
      cast.mixer.uncacheRoot(actor)
      actor.traverse((o) => {
        if (o instanceof T.SkinnedMesh) o.skeleton.dispose()
      })
    },
    [actor, cast],
  )
  const turn = useMemo(() => new T.Quaternion(), [])
  const angles = useMemo(() => new T.Euler(), [])
  useFrame(({ pointer }, dt) => {
    if (reduced) return
    const step = Math.min(dt, 0.12)
    // The mixer skips unchanged values, so hand it back its own pose first.
    walker?.restore()
    head?.node.quaternion.copy(head.base)
    cast.update(step)
    if (!head) return
    head.base.copy(head.node.quaternion)
    const attentive = pose === 'sit' || pose === 'stand' ? 1 : 0
    head.yaw = T.MathUtils.damp(head.yaw, pointer.x * 0.24 * attentive, 4, step)
    head.pitch = T.MathUtils.damp(head.pitch, -pointer.y * 0.11 * attentive, 4, step)
    head.node.quaternion.multiply(turn.setFromEuler(angles.set(head.pitch, head.yaw, 0)))
  })
  return <primitive object={actor} />
}
