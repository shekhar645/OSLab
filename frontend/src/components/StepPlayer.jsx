import { useEffect, useState } from 'react'
export default function StepPlayer({index,count,onChange,caption='Step',active=true}){
  const [playing,setPlaying]=useState(false)
  const [speed,setSpeed]=useState('1')
  const finished=index>=count-1
  useEffect(()=>{
    if(!playing||finished||!active||count<2)return
    const timer=setInterval(()=>onChange(i=>Math.min(i+1,count-1)),Math.max(100,650/Number(speed)))
    return()=>clearInterval(timer)
  },[playing,finished,count,speed,onChange,active])
  function toggle(){
    if(finished){onChange(0);setPlaying(true)}
    else setPlaying(p=>!p)
  }
  function seek(i){setPlaying(false);onChange(i)}
  return <div className="playback">
    <div className="play-controls">
      <button type="button" className="secondary small" disabled={index===0} onClick={()=>seek(index-1)}>Previous</button>
      <button type="button" className="play-button small" disabled={count<2||!active} onClick={toggle}>{playing&&!finished?'Ⅱ Pause':'▶ Play'}</button>
      <button type="button" className="secondary small" disabled={finished} onClick={()=>seek(index+1)}>Next</button>
      <span className="play-count">{caption} {index+1}/{count}</span>
      <select aria-label="Playback speed" value={speed} onChange={e=>setSpeed(e.target.value)}><option value="0.5">0.5×</option><option value="1">1×</option><option value="2">2×</option><option value="4">4×</option></select>
    </div>
    <input aria-label={caption+' position'} type="range" min="0" max={Math.max(0,count-1)} step="1" value={index} disabled={count<2} onChange={e=>seek(Number(e.target.value))}/>
  </div>
}
