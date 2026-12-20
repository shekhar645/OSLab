import { useState } from 'react'
import { post } from '../services/api'
import { Metric, ErrorNotice, PageHeading, EmptyState } from '../components/Shared'
const sample='alloc P1 200\nalloc P2 300\nalloc P3 100\nfree P1\nalloc P4 120\nfree P2\nalloc P5 250'
const colors=['#477eae','#6b8f7a','#a77d56','#8276a4','#ad6d74','#577c89']
const strategies=[['FIRST','First fit'],['BEST','Best fit'],['WORST','Worst fit']]
function parseEvents(text,max) {
  const lines=text.trim().split(/\n/).filter(line=>line.trim())
  if(!lines.length||lines.length>100) throw new Error('Enter 1 to 100 events.')
  return lines.map((line,i)=>{
    const [operation,owner,size,...extra]=line.trim().split(/\s+/)
    if(!/^[A-Za-z0-9_-]{1,16}$/.test(owner||'')||extra.length||
       (operation!=='alloc'&&operation!=='free')||
       (operation==='alloc'&&(!/^\d+$/.test(size||'')||Number(size)<1||Number(size)>max))||
       (operation==='free'&&size!==undefined))
      throw new Error('Invalid event on line '+(i+1)+'. Use alloc P1 150 or free P1.')
    return {operation,owner,size:operation==='alloc'?Number(size):0}
  })
}
export default function AllocationPage(){
  const [total,setTotal]=useState('1000'),[algo,setAlgo]=useState('FIRST'),[events,setEvents]=useState(sample)
  const [result,setResult]=useState(null),[index,setIndex]=useState(0),[busy,setBusy]=useState(false),[error,setError]=useState('')
  function clear(){setResult(null);setIndex(0);setError('')}
  async function run(e){e.preventDefault();setBusy(true);clear()
    try{setResult(await post('allocation',{total:Number(total),algorithm:algo,events:parseEvents(events,Number(total))}))}
    catch(e){setError(e.message)}finally{setBusy(false)}
  }
  const step=result?.steps[index]
  const owners=result? [...new Set(result.steps.flatMap(s=>s.blocks.map(b=>b.owner)).filter(Boolean))]:[]
  return <div><PageHeading title="Memory allocation" description="Contiguous variable-size allocation, deallocation and coalescing."/>
    <div className="workbench"><form className="panel configuration" onSubmit={run}><fieldset disabled={busy}>
      <div className="panel-head"><h2>Configuration</h2><button className="secondary small" type="button" onClick={()=>{setTotal('1000');setAlgo('FIRST');setEvents(sample);clear()}}>Reset</button></div>
      <div className="controls"><label>Memory size<input type="number" min="1" max="100000" required value={total} onChange={e=>{setTotal(e.target.value);clear()}}/></label><label>Allocation policy<select value={algo} onChange={e=>{setAlgo(e.target.value);clear()}}>{strategies.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label></div>
      <label>Operation sequence<textarea className="code-input" rows={9} value={events} required onChange={e=>{setEvents(e.target.value);clear()}} spellCheck={false}/></label>
      <p className="hint">One operation per line: <code>alloc P1 200</code> or <code>free P1</code>.</p>
      <div className="actions"><button type="submit">{busy?'Running…':'Run allocation'}</button></div>
    </fieldset></form>
    <div className="results-column"><ErrorNotice error={error}/>
    {step?<section className="panel"><div className="panel-head"><h2>Memory map</h2><span className="quiet">{result.total} units</span></div>
      <div className="metrics"><Metric label="Allocated" value={step.usedMemory}/><Metric label="Free" value={step.freeMemory}/><Metric label="Largest hole" value={step.largestHole}/><Metric label="Fragmented free" value={step.freeMemory-step.largestHole}/></div>
      <div className="step-control"><button className="secondary small" disabled={index===0} onClick={()=>setIndex(i=>i-1)}>Previous</button><span>Event {index+1} / {result.steps.length}</span><button className="secondary small" disabled={index===result.steps.length-1} onClick={()=>setIndex(i=>i+1)}>Next</button></div>
      <p className="event-status"><strong className={step.success?'hit':'fault'}>{step.success?'Success':'Rejected'}</strong> · {step.message}</p>
      <div className="memory-map">{step.blocks.map((b,i)=><div key={i} title={`Address ${b.start}–${b.start+b.size-1}; ${b.owner||'Free'}: ${b.size}`}
        style={{flex:b.size,background:b.owner?colors[owners.indexOf(b.owner)%colors.length]:'#e3e8ed'}} className={'memory-block '+(b.owner?'used':'free')}><strong>{b.owner||'Free'}</strong><small>{b.size}</small></div>)}</div>
      <div className="scroll"><table><thead><tr><th>Address</th><th>Size</th><th>Owner</th></tr></thead><tbody>{step.blocks.map(b=><tr key={b.start}><td>{b.start}–{b.start+b.size-1}</td><td>{b.size}</td><td>{b.owner||'Free'}</td></tr>)}</tbody></table></div>
      <p className="hint">Exact-size blocks: no internal fragmentation in this model. Fragmented free = free memory minus largest contiguous hole.</p>
      </section>:!error&&<EmptyState text="Run allocation to inspect address ranges and free holes."/>}
    {result&&<section className="panel"><h2>Operation history</h2><div className="scroll"><table><thead><tr><th>Event</th><th>Operation</th><th>Outcome</th><th>Free</th></tr></thead><tbody>{result.steps.map((s,i)=><tr key={i} className={i===index?'selected':''}><td><button className="secondary small" onClick={()=>setIndex(i)}>{i+1}</button></td><td>{s.operation} {s.owner} {s.operation==='alloc'?s.size:''}</td><td className={s.success?'hit':'fault'}>{s.success?'OK':'Rejected'}</td><td>{s.freeMemory}</td></tr>)}</tbody></table></div></section>}
    </div></div>
  </div>
}
