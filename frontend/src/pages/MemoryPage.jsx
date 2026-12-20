import { useState } from 'react'
import { post, parseSequence } from '../services/api'
import { Metric, ErrorNotice, PageHeading, EmptyState } from '../components/Shared'

const algorithms=[['FIFO','FIFO'],['LRU','Least Recently Used'],['OPT','Optimal'],['CLOCK','Clock (second chance)']]
const sample='7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2'
export default function MemoryPage(){
  const [refs,setRefs]=useState(sample),[frames,setFrames]=useState('3'),[algo,setAlgo]=useState('FIFO')
  const [result,setResult]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false)
  const [selected,setSelected]=useState(0)
  function clear(){setResult(null);setError('');setSelected(0)}
  async function run(e){e.preventDefault();setBusy(true);clear()
    try{setResult(await post('pages',{references:parseSequence(refs),frames:Number(frames),algorithm:algo}))}catch(e){setError(e.message)}finally{setBusy(false)}
  }
  const step=result?.steps[selected]
  return <div>
    <PageHeading title="Virtual memory" description="Trace page replacement decisions, frame contents, page hits and faults."/>
    <div className="workbench"><form className="panel configuration" onSubmit={run}><fieldset disabled={busy}>
      <div className="panel-head"><h2>Reference stream</h2><button className="secondary" type="button" onClick={()=>{setRefs(sample);setFrames('3');setAlgo('FIFO');clear()}}>Reset</button></div>
      <div className="controls"><label>Page references<textarea rows={3} required value={refs} onChange={e=>{setRefs(e.target.value);clear()}}/></label></div>
      <div className="controls"><label>Algorithm<select value={algo} onChange={e=>{setAlgo(e.target.value);clear()}}>{algorithms.map(([a,name])=><option value={a} key={a}>{name}</option>)}</select></label><label>Physical frames<input type="number" min="1" max="20" required value={frames} onChange={e=>{setFrames(e.target.value);clear()}}/></label></div>
      <div className="actions"><button type="submit">{busy?'Simulating…':'Run simulation'}</button></div>
    </fieldset></form>
    <div className="results-column"><ErrorNotice error={error}/>
    {result ? <section className="panel">
      <h2>Replacement results</h2><div className="metrics"><Metric label="Page faults" value={result.faults}/><Metric label="Page hits" value={result.hits}/><Metric label="Hit rate" value={result.hitRate.toFixed(1)} unit="%"/></div>
      <h3>Inspect a reference</h3>
      <div className="step-control"><button type="button" className="secondary" disabled={selected===0} onClick={()=>setSelected(x=>x-1)}>Previous</button><span>Step {selected+1} / {result.steps.length}</span><button type="button" className="secondary" disabled={selected===result.steps.length-1} onClick={()=>setSelected(x=>x+1)}>Next</button></div>
      <p>Reference {step.reference} · <span className={step.fault?'fault':'hit'}>{step.fault?'Page fault':'Page hit'}</span>{step.evicted>=0?' · Evicted '+step.evicted:''}</p>
      <div className="frames">{step.frames.map((p,i)=><div className={'frame '+(p===step.reference?'active':'')} key={i}><small>Frame {i+1}</small><strong>{p<0?'—':p}</strong></div>)}</div>
      <h3>Full trace</h3><div className="scroll"><table><thead><tr><th>Step</th><th>Reference</th>{step.frames.map((_,i)=><th key={i}>F{i+1}</th>)}<th>Outcome</th></tr></thead><tbody>{result.steps.map((s,i)=><tr key={i} className={selected===i?'selected':''}><td><button className="secondary small" onClick={()=>setSelected(i)}>{i+1}</button></td><td>{s.reference}</td>{s.frames.map((p,j)=><td key={j}>{p<0?'—':p}</td>)}<td className={s.fault?'fault':'hit'}>{s.fault?'Fault':'Hit'}</td></tr>)}</tbody></table></div>
    </section> : !error&&<EmptyState text="Run a page replacement simulation to inspect frame states."/>}
    </div></div>
  </div>
}
