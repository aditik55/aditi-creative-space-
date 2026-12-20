import * as T from 'three'
export function motion(){
  const clips=[]
  function clip(name,duration,poses){
    const tracks=Object.entries(poses).map(([key,values])=>{
      const times=values.map((_,i)=>i*duration/(values.length-1))
      if(key.includes('.'))return new T.VectorKeyframeTrack(key,times,values.flat())
      return new T.QuaternionKeyframeTrack(key+'.quaternion',times,values.flatMap(v=>new T.Quaternion().setFromEuler(new T.Euler(...v)).toArray()))
    })
    clips.push(new T.AnimationClip(name,duration,tracks))
  }
  const still=[0,0,0]
  clip('SeatedIdle',4,{
    'Torso.position':[still,[0,.021,0],still],
    UpperL:[[-.74,0,-.35],[-.7,0,-.37],[-.74,0,-.35]],
    ForeL:[[-1,0,0],[-1.06,0,0],[-1,0,0]],
    HipL:[[-1.55,0,0]],HipR:[[-1.55,0,0]],KneeL:[[1.55,0,0]],KneeR:[[1.55,0,0]]
  })
  const greet=[-.12,-.247,.064]
  clip('LookAtVisitor',5,{Head:[greet,[-.087,-.176,-.03],greet]})
  clip('Wave',4.8,{
    UpperR:[[0,-.43,1.16],[0,-.43,1.26],[0,-.43,1.22],[0,-.43,1.2],[0,-.43,1.16]],
    ForeR:[1.59,1.78,1.52,1.79,1.54,1.73,1.65,1.62,1.59].map(a=>[.22,0,a]),
    HandR:[.04,.3,-.24,.35,-.24,.33,-.19,.07,.04].map(z=>[0,.21,z])
  })
  clip('SmileBlink',4.5,{
    'Smile.scale':[[1,1,1],[.93,.87,1],[1,1,1]]
  })
  clips.at(-1).tracks.push(new T.VectorKeyframeTrack('Eyes.scale',[0,2.81,2.91,3.01,4.5],[1,1,1,1,1,1,1,.063,1,1,1,1,1,1,1]))
  clip('Monitor',1.25,{
    Head:[greet,[-.216,-.28,.09],[.02,-.87,.04],[.066,-1.17,0]],
    UpperR:[[0,-.43,1.2],[-.5,-.29,.61],[-1,0,.24]],
    ForeR:[[.22,0,1.65],[-.6,0,.71],[-.83,0,-.23]]
  })
  const rest={UpperL:[[0,0,-.18]],UpperR:[[0,0,.18]],ForeL:[[-.092,0,0]],ForeR:[[-.092,0,0]],HipL:[still],HipR:[still],KneeL:[still],KneeR:[still]}
  clip('StandingIdle',3,{...rest,'Torso.position':[still,[0,.022,0],still],Head:[greet,[-.04,.12,0],greet]})
  const walk={'Torso.position':[still,[0,.05,0],still,[0,.05,0],still],Head:[[0,0,.04],[0,0,-.04],[0,0,.04]]}
  for(const s of [-1,1]){
    const side=s>0?'R':'L'
    walk['Hip'+side]=[s,0,-s,0,s].map(i=>[i*.52,0,0])
    walk['Knee'+side]=(s>0?[.12,.72,.11,.03,.12]:[.11,.03,.12,.72,.11]).map(i=>[i,0,0])
    walk['Upper'+side]=[s,0,-s,0,s].map(i=>[-i*.42,0,s*.19])
    walk['Fore'+side]=[[-.27,0,0]]
  }
  clip('Walk',.92,walk)
  return clips
}
