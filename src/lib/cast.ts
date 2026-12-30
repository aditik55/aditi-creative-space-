import * as T from 'three'

/**
 * Blends a character between poses. Every clip eases toward its own target, so
 * the weights always add up to one, even when a pose changes halfway through a
 * blend. Without that the rig falls back to its bind pose, which is seated.
 */
export class Cast {
  private actions = new Map<string, { action: T.AnimationAction; goal: number }>()
  readonly mixer: T.AnimationMixer
  constructor(mixer: T.AnimationMixer, clips: T.AnimationClip[]) {
    this.mixer = mixer
    for (const clip of clips) this.actions.set(clip.name, { action: mixer.clipAction(clip), goal: 0 })
  }
  get(name: string) {
    return this.actions.get(name)!.action
  }
  /** Show exactly these clips and ease the others out. */
  pose(names: string[]) {
    for (const name of this.actions.keys()) this.aim(name, names.includes(name) ? 1 : 0)
  }
  aim(name: string, goal: number, restart = false) {
    const entry = this.actions.get(name)!
    entry.goal = goal
    if (goal && (restart || !entry.action.isRunning())) {
      const weight = entry.action.isScheduled() ? entry.action.weight : 0
      entry.action.reset().play()
      entry.action.setEffectiveWeight(weight)
    }
  }
  /** Jump straight to the targets, for a first frame or reduced motion. */
  settle(time?: number) {
    for (const { action, goal } of this.actions.values()) {
      if (goal) action.setEffectiveWeight(goal)
      else action.stop()
    }
    if (time !== undefined) this.mixer.setTime(time)
  }
  update(dt: number) {
    const share = 1 - Math.exp(-dt * 11)
    for (const { action, goal } of this.actions.values()) {
      if (!action.isScheduled()) continue
      const weight = action.weight + (goal - action.weight) * share
      if (!goal && weight < 0.002) action.stop()
      else action.setEffectiveWeight(weight)
    }
    this.mixer.update(dt)
  }
}
