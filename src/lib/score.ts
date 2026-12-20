import type {Stage} from '../hooks/useJourney'
// Original score. The context is created only from a user gesture.
export class Score{
  context=new AudioContext()
  master=this.context.createGain()
  private track=this.context.createGain()
  private beat?:number
  private noise=this.context.createBuffer(1,this.context.sampleRate*3,this.context.sampleRate)
  constructor(){
    this.master.connect(this.context.destination)
    this.master.gain.value=0
    const data=this.noise.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  }
  volume(v:number){
    this.master.gain.setTargetAtTime(v,this.context.currentTime,.035)
  }
  private tone(frequency:number,delay:number,length:number,level:number,end=frequency){
    const ctx=this.context,t=ctx.currentTime+delay
    const source=ctx.createOscillator(),g=ctx.createGain()
    source.frequency.setValueAtTime(frequency,t)
    source.frequency.exponentialRampToValueAtTime(end,t+length)
    g.gain.setValueAtTime(0,t)
    g.gain.linearRampToValueAtTime(level,t+Math.min(.046,length*.17))
    g.gain.exponentialRampToValueAtTime(.0001,t+length)
    source.connect(g).connect(this.track);source.start(t);source.stop(t+length)
  }
  private air(delay:number,length:number,level:number,frequency:number,end=frequency){
    const ctx=this.context,t=ctx.currentTime+delay
    const source=ctx.createBufferSource(),g=ctx.createGain(),filter=ctx.createBiquadFilter()
    source.buffer=this.noise;source.loop=true
    filter.type='lowpass';filter.frequency.setValueAtTime(frequency,t)
    filter.frequency.exponentialRampToValueAtTime(end,t+length)
    g.gain.setValueAtTime(0,t)
    g.gain.linearRampToValueAtTime(level,t+length*.39)
    g.gain.linearRampToValueAtTime(0,t+length)
    source.connect(filter).connect(g).connect(this.track)
    source.start(t);source.stop(t+length)
  }
  play(stage:Stage){
    const old=this.track
    old.gain.setTargetAtTime(0,this.context.currentTime,.06)
    window.setTimeout(()=>old.disconnect(),400)
    this.track=this.context.createGain();this.track.connect(this.master)
    clearInterval(this.beat)
    if(stage==='launch'){
      this.air(0,.057,.31,4800);this.tone(362,0,.078,.144,135)
      this.tone(329,.29,1.67,.16,660);this.tone(494,.61,1.52,.12,988)
      this.air(.48,2,.44,249,2400)
    }else if(stage==='flight'){
      this.air(0,2.9,.58,3100,132)
      this.tone(124,0,2.83,.48,42)
      for(let i=0;i<10;i++)this.tone(294*2**(i/7),i*.18,1.1,.072)
    }else{
      const paris=stage==='paris'
      const chords=paris?[[62,66,69,73],[59,62,66,69],[55,59,62,69],[57,61,64,71]]:[[57,60,64,71],[53,57,60,64],[48,55,59,64],[55,59,62,69]]
      let bar=0
      const phrase=()=>{
        const chord=chords[bar++%4],note=(i:number)=>440*2**((i-69)/12)
        this.tone(note(chord[0]-12),0,3.91,.154)
        const step=paris?.375:.5
        const melody=paris?[2,0,1,3,1,2,0,1]:[0,1,2,3,1,2,3,2]
        melody.forEach((n,i)=>{
          const pitch=note(chord[n]+(i===3?12:0))
          this.tone(pitch,step*i,2,.088)
          this.tone(pitch*2,step*i,.57,.018)
        })
        if(paris){
          this.air(0,3.7,.109,740,1250)
          if(bar%3===0){this.tone(1540,.6,.18,.04,2100);this.tone(1890,.88,.29,.033,1230)}
        }else if(bar%2)for(const t of [1,1.12,1.36,1.48]){
          this.air(t,.032,.16,3200);this.tone(217,t,.051,.092,121)
        }
      }
      phrase();this.beat=window.setInterval(phrase,paris?3000:4000)
    }
  }
  dispose(){
    clearInterval(this.beat)
    void this.context.close()
  }
}
