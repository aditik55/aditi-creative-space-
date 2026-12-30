import * as T from 'three'
export function motion(){
  const clips=[]
  function clip(name,duration,poses){
    const tracks=Object.entries(poses).map(([key,values])=>{
      const times=values.map((_,i)=>i*duration/Math.max(1,values.length-1))
      if(key.includes('.'))return new T.VectorKeyframeTrack(key,times,values.flat())
      return new T.QuaternionKeyframeTrack(key+'.quaternion',times,values.flatMap(v=>new T.Quaternion().setFromEuler(new T.Euler(...v)).toArray()))
    })
    clips.push(new T.AnimationClip(name,duration,tracks))
  }
  const still=[0,0,0],hips=[0,.14,0]
  clip('SeatedIdle',4,{
    'Torso.position':[still,[0,.021,0],still],'Pelvis.position':[hips,[0,.161,0],hips],Pelvis:[still],AnkleL:[still],AnkleR:[still],
    UpperL:[[-.98,0,-.2],[-.95,0,-.21],[-.98,0,-.2]],
    ForeL:[[-.58,0,.34],[-.61,0,.34],[-.58,0,.34]],HandL:[[.08,0,0]],
    HipL:[[-1.55,0,0]],HipR:[[-1.55,0,0]],KneeL:[[1.55,0,0]],KneeR:[[1.55,0,0]]
  })
  const greet=[-.12,-.247,.064]
  clip('LookAtVisitor',5,{Head:[greet,[-.087,-.176,-.03],greet]})
  clip('Wave',4.8,{
    UpperR:[[0,-.43,.9],[0,-.43,.98],[0,-.43,.95],[0,-.43,.93],[0,-.43,.9]],
    ForeR:[1.93,2.1,1.86,2.11,1.88,2.06,1.99,1.96,1.93].map(a=>[.22,0,a]),
    HandR:[.04,.3,-.24,.35,-.24,.33,-.19,.07,.04].map(z=>[0,.21,z])
  })
  clip('SmileBlink',4.5,{
    'Smile.scale':[[1,1,1],[.985,.96,1.022],[1,1,1]]
  })
  clips.at(-1).tracks.push(new T.VectorKeyframeTrack('Eyes.scale',[0,2.81,2.91,3.01,4.5],[1,1,1,1,1,1,1,.063,1,1,1,1,1,1,1]))
  clip('Monitor',1.25,{
    Head:[greet,[-.216,-.28,.09],[.02,-.87,.04],[.066,-1.17,0]],
    UpperR:[[0,-.43,.93],[-.5,-.29,.61],[-1,0,.24]],
    ForeR:[[.22,0,1.97],[-.6,0,.71],[-.83,0,-.23]]
  })
  const rest={HandL:[[0,1.05,0]],HandR:[[0,-1.05,0]],UpperL:[[0,0,-.2]],UpperR:[[0,0,.2]],ForeL:[[-.092,0,0]],ForeR:[[-.092,0,0]],HipL:[still],HipR:[still],KneeL:[still],KneeR:[still],AnkleL:[still],AnkleR:[still],Pelvis:[still],'Pelvis.position':[hips]}
  clip('StandingIdle',3,{...rest,'Torso.position':[still,[0,.022,0],still],Head:[greet,[-.04,.12,0],greet]})
  // The carriage of a walk. src/lib/gait.ts adds the steps, the turning hips and the swinging arms to it.
  const walk={'Torso.position':[still],'Pelvis.position':[hips],Pelvis:[still],Head:[still]}
  for(const s of [-1,1]){
    const side=s>0?'R':'L'
    walk['Hip'+side]=[s,0,-s,0,s].map(i=>[i*.37,0,0])
    walk['Knee'+side]=(s>0?[.12,.56,.1,.03,.12]:[.1,.03,.12,.56,.1]).map(i=>[i,0,0])
    walk['Ankle'+side]=[still]
    walk['Upper'+side]=[[0,0,s*.2]]
    walk['Fore'+side]=[[-.27,0,0]]
    walk['Hand'+side]=[[0,s*-1.15,0]]
  }
  clip('Walk',.92,walk)
  return clips
}
