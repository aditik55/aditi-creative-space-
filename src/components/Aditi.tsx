import { useGLTF } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useEffect } from 'react'
import * as T from 'three'
export function Aditi({ pose = 'sit' }: { pose?: 'sit' | 'monitor' | 'walk' | 'stand' }) {
  const { scene, animations } = useGLTF('/models/aditi.glb')
  const actor = useMemo(() => {
    const root = scene.clone()
    root.traverse((o) => {
      if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = true
    })
    return root
  }, [scene])
  const mixer = useMemo(() => new T.AnimationMixer(actor), [actor])
  const invalidate = useThree((s) => s.invalidate)
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  useEffect(() => {
    const active = [
      'SmileBlink',
      ...{
        sit: ['SeatedIdle', 'Wave', 'LookAtVisitor'],
        monitor: ['SeatedIdle', 'Monitor'],
        stand: ['StandingIdle'],
        walk: ['Walk'],
      }[pose],
    ]
    animations.forEach((clip) => {
      const a = mixer.clipAction(clip)
      if (active.includes(clip.name)) {
        if (clip.name === 'Monitor') {
          a.setLoop(T.LoopOnce, 1)
          a.clampWhenFinished = true
        }
        if (!a.isRunning()) a.reset().fadeIn(0.2).play()
      } else if (a.isRunning() || a.paused) a.fadeOut(0.2)
    })
    if (reduced) {
      mixer.update(0.32)
      mixer.setTime(0.4)
      invalidate()
    }
  }, [pose, mixer, animations, reduced, invalidate])
  useEffect(
    () => () => {
      mixer.stopAllAction()
      mixer.uncacheRoot(actor)
    },
    [actor, mixer],
  )
  useFrame((_, dt) => {
    if (!reduced) mixer.update(Math.min(dt, 0.12))
  })
  return <primitive object={actor} />
}
