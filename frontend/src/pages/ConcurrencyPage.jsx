import {useState} from 'react'
import {post} from '../services/api'
import {Metric,ErrorNotice,PageHeading,EmptyState} from '../components/Shared'
import StepPlayer from '../components/StepPlayer'
export default function ConcurrencyPage({active}){
  const [mode,setMode]=useState('PC'),[first,setFirst]=useState('2'),[second,setSecond]=useState('2'),[capacity,setCapacity]=useState('4'),[iterations,setIterations]=useState('6')
  const [result,setResult]=useState(null),[index,setIndex]=useState(0),[error,setError]=useState(''),[busy,setBusy]=useState(false)
  const pc=mode==='PC'
  function clear(){setResult(null);setIndex(0);setError('')}
  async function run(e){e.preventDefault();setBusy(true);clear()
    try{setResult(await post('sync',{mode,first:Number(first),second:Number(second),capacity:Number(capacity),iterations:Number(iterations)}))}
    catch(e){setError(e.message)}finally{setBusy(false)}
  }
  const step=result?.events[index]
  return <div><PageHeading title="Process synchronization" description="Inspect execution traces from actual C++ threads and shared-resource locks."/>
    <div className="workbench"><form className="panel configuration" onSubmit={run}><fieldset disabled={busy}>
      <div className="panel-head"><h2>Thread configuration</h2><span className="native-label">Native threads</span></div>
      <label>Demonstration<select value={mode} onChange={e=>{setMode(e.target.value);clear()}}><option value="PC">Bounded producer–consumer</option><option value="RW">Readers–writers</option></select></label>
      <div className="controls"><label>{pc?'Producers':'Readers'}<input type="number" min="1" max="4" required value={first} onChange={e=>{setFirst(e.target.value);clear()}}/></label><label>{pc?'Consumers':'Writers'}<input type="number" min="1" max="4" required value={second} onChange={e=>{setSecond(e.target.value);clear()}}/></label></div>
      <div className="controls">{pc&&<label>Buffer capacity<input type="number" min="1" max="12" required value={capacity} onChange={e=>{setCapacity(e.target.value);clear()}}/></label>}<label>{pc?'Items per producer':'Iterations per thread'}<input type="number" min="1" max={pc?20:10} required value={iterations} onChange={e=>{setIterations(e.target.value);clear()}}/></label></div>
      <p className="hint">{pc?'std::mutex + condition variables protect the bounded queue.':'std::shared_mutex allows concurrent readers and exclusive writers.'} Actual thread interleavings can differ on each run.</p>
      <div className="actions"><button type="submit">{busy?'Executing…':'Run threads'}</button></div>
    </fieldset></form><div className="results-column"><ErrorNotice error={error}/>
    {step?<section className="panel"><div className="panel-head"><h2>Execution trace</h2><span className="quiet">{result.events.length} events</span></div>
      <div className="metrics">{pc?<><Metric label="Produced" value={result.produced}/><Metric label="Consumed" value={result.consumed}/><Metric label="Peak buffer" value={result.maxBuffered}/></>:<><Metric label="Active readers" value={step.readers}/><Metric label="Active writers" value={step.writers}/><Metric label="Shared value" value={step.value}/><Metric label="Final value" value={result.finalValue}/></>}</div>
      <StepPlayer key={result.events.length} index={index} count={result.events.length} onChange={setIndex} caption="Event" active={active}/>
      <div className="event-status trace-highlight" key={index}><strong>{step.actor}</strong> · {step.action}{pc?' item '+step.item:''}</div>
      {pc?<div className="buffer-grid">{Array.from({length:Number(capacity)},(_,i)=><div key={i} className={'buffer-slot '+(i<step.buffer.length?'occupied':'')}><small>Slot {i+1}</small><strong>{step.buffer[i]??'—'}</strong></div>)}</div>:<div className="concurrency-bars"><div><span>Readers</span><div className="bar-track"><div style={{width:`${step.readers/Number(first)*100}%`}}/></div><b>{step.readers}</b></div><div><span>Writer</span><div className="bar-track"><div style={{width:`${step.writers*100}%`}}/></div><b>{step.writers}</b></div></div>}
      <h3>Event history</h3><div className="scroll trace-table"><table><thead><tr><th>#</th><th>Thread</th><th>Action</th>{pc?<><th>Item</th><th>Buffer size</th></>:<><th>Readers</th><th>Writers</th><th>Value</th></>}</tr></thead><tbody>{result.events.map((x,i)=><tr className={i===index?'selected':''} key={i}><td><button type="button" className="secondary small" onClick={()=>setIndex(i)}>{i+1}</button></td><td>{x.actor}</td><td>{x.action}</td>{pc?<><td>{x.item}</td><td>{x.buffer.length}</td></>:<><td>{x.readers}</td><td>{x.writers}</td><td>{x.value}</td></>}</tr>)}</tbody></table></div>
      </section>:!error&&<EmptyState text="Run threads, then replay the recorded synchronization events."/>}</div></div>
  </div>
}
