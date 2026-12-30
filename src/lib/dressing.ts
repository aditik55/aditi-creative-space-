// Loose things standing in the street: kind, x, z, turn, and the radius to keep
// clear around them. No rendering code, so `test:plan` can check every one.
export type Prop=[kind:'crates'|'bistro',x:number,z:number,turn:number,radius:number]
export const dressing:Prop[]=[
  ['crates',-24.98,10.75,.25,.62],
  ['crates',5.15,26.35,-1.4,.62],
  ['crates',-10.4,-4.5,.5,.62],
  ['crates',16.4,-4.5,-.4,.62],
  ['bistro',16.4,20.3,.5,1],
  ['bistro',-13.5,20.4,-.35,1],
]
/** Grass: x, z, width and depth. */
export const lawns:[number,number,number,number][]=[[24,27,20,5.4],[-24,27,20,5.4],[38.6,26,3,4]]
