import { useState } from 'react'
import StepPlayer from '../components/StepPlayer'
import { post, parseSequence } from '../services/api'
import { Metric, ErrorNotice, PageHeading, EmptyState } from '../components/Shared'
const initial='98, 183, 37, 122, 14, 124, 65, 67'
const algorithms=['FCFS','SSTF','SCAN','CSCAN','LOOK','CLOOK']
const labels={CSCAN:'C-SCAN',CLOOK:'C-LOOK'}

export default function DiskPage({active}){
  const [requests,setRequests]=useState(initial),[head,setHead]=useState('53'),[max,setMax]=useState('199'),[direction,setDirection]=useState('up'),[algo,setAlgo]=useState('FCFS')
  const [result,setResult]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[index,setIndex]=useState(0)
  function change(set,value){set(value);setResult(null);setError('');setIndex(0)}
  async function run(e){e.preventDefault();setBusy(true);setError('');setResult(null);setIndex(0)
    try{setResult(await post('disk',{requests:parseSequence(requests,Number(max)),head:Number(head),maxCylinder:Number(max),direction,algorithm:algo}))}catch(e){setError(e.message)}finally{setBusy(false)}
  }
  return <div>
    <PageHeading title="Disk scheduling" description="Compare how head movement and request ordering affect seek distance."/>
    <div className="workbench"><form className="panel configuration" onSubmit={run}><fieldset disabled={busy}>
      <div className="panel-head"><h2>Disk workload</h2><button className="secondary" type="button" onClick={()=>{setRequests(initial);setHead('53');setMax('199');setDirection('up');setAlgo('FCFS');setResult(null);setError('');setIndex(0)}}>Reset</button></div>
      <label>Request queue<textarea rows={3} required value={requests} onChange={e=>change(setRequests,e.target.value)}/></label>
      <div className="controls"><label>Algorithm<select value={algo} onChange={e=>change(setAlgo,e.target.value)}>{algorithms.map(a=><option key={a} value={a}>{labels[a]||a}</option>)}</select></label><label>Initial head<input type="number" min="0" max={max} required value={head} onChange={e=>change(setHead,e.target.value)}/></label><label>Maximum cylinder<input type="number" min="1" max="100000" required value={max} onChange={e=>change(setMax,e.target.value)}/></label><label>Direction<select value={direction} onChange={e=>change(setDirection,e.target.value)}><option value="up">Toward higher cylinders</option><option value="down">Toward lower cylinders</option></select></label></div>
      <div className="actions"><button type="submit">{busy?'Simulating…':'Run simulation'}</button></div>
    </fieldset></form>
    <div className="results-column"><ErrorNotice error={error}/>
    {result?<section className="panel">
      <h2>Head movement</h2><div className="metrics"><Metric label="Total movement" value={result.movement} unit=" cylinders"/><Metric label="Requests served" value={result.path.filter(s=>s.kind==='request').length}/><Metric label="Path points" value={result.path.length}/></div>
      <h3>Head position</h3>
      <StepPlayer index={index} count={result.path.length} onChange={setIndex} caption="Path" active={active}/>
      <div className="head-track"><div className="head-marker" style={{left:`${result.path[index].cylinder/Number(max)*100}%`}}><span>{result.path[index].cylinder}</span></div></div><div className="meter-labels"><span>0</span><span>{max}</span></div>
      <h3>Execution order</h3><div className="sequence">{result.path.map((s,i)=><div key={i} className={'chip '+(s.kind==='request'?'':'boundary')+(i===index?' active-chip':'')} title={s.kind}>{i>0&&<span className="arrow">→ </span>}{s.cylinder}<small>{s.kind}</small></div>)}</div>
      <h3>Seek distances</h3>{result.path.slice(1).map((s,i)=>{const before=result.path[i].cylinder,d=Math.abs(s.cylinder-before);return <div className="bar-row" key={i}><span>{before} → {s.cylinder} <small>({s.kind})</small></span><div className="bar-track"><div style={{width:`${d/Number(max)*100}%`}}/></div><strong>{d}</strong></div>})}
      <p className="hint">SCAN variants stop when all requests are served. Physical circular wrap distance is included. FCFS and SSTF ignore initial direction.</p>
    </section>:!error&&<EmptyState text="Run the workload to visualize the disk head’s path."/>}
    </div></div>
  </div>
}
