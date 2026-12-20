import { useEffect, useState } from 'react'
import { post } from '../services/api'
import { Metric, ErrorNotice, PageHeading, EmptyState } from '../components/Shared'

const algorithms = [
  ['FCFS','First Come, First Served'], ['SJF','Shortest Job First'], ['SRTF','Shortest Remaining Time First'],
  ['RR','Round Robin'], ['PRIORITY','Priority (non-preemptive)'], ['PRIORITY_PREEMPTIVE','Priority (preemptive)']
]
const sample = [{arrival:'0',burst:'5',priority:'2'},{arrival:'1',burst:'3',priority:'1'},{arrival:'2',burst:'2',priority:'0'}]
const colors = ['#3977df','#079876','#9c65dd','#d97724','#168db1','#cb527f','#6a8a38','#575bd9']

function Timeline({result}) {
  const width=Math.max(300,result.totalTime*28)
  return <div className="scroll"><div className="gantt" style={{width}}>
    {result.timeline.map((s,i) => <div key={i} className="slice"
      title={`${s.id ? 'P'+s.id : 'Idle'}: ${s.start}–${s.end}`}
      style={{flex:s.end-s.start,background:s.id ? colors[(s.id-1)%colors.length]:'#52637b'}}>
      <strong>{s.id ? 'P'+s.id : 'Idle'}</strong><small>{s.start}–{s.end}</small>
    </div>)}
  </div></div>
}
export default function SchedulingPage() {
  const [processes,setProcesses]=useState(sample)
  const [algorithm,setAlgorithm]=useState('FCFS')
  const [quantum,setQuantum]=useState('2')
  const [result,setResult]=useState(null)
  const [comparison,setComparison]=useState(null)
  const [busy,setBusy]=useState('sim')
  const [error,setError]=useState('')
  useEffect(()=>{
    let live=true
    post('schedule',{algorithm:'FCFS',quantum:2,processes:sample.map(p=>({arrival:Number(p.arrival),burst:Number(p.burst),priority:Number(p.priority)}))})
      .then(data=>{if(live)setResult(data)})
      .catch(e=>{if(live)setError(e.message)})
      .finally(()=>{if(live)setBusy('')})
    return()=>{live=false}
  },[])
  function clear(){setResult(null);setComparison(null);setError('')}
  function change(i,key,value){setProcesses(old=>old.map((p,k)=>i===k?{...p,[key]:value}:p));clear()}
  function payload(a){
    return {algorithm:a,quantum:Number(quantum),processes:processes.map(p=>({arrival:Number(p.arrival),burst:Number(p.burst),priority:Number(p.priority)}))}
  }
  async function run(e){
    e.preventDefault();setBusy('sim');setError('');setResult(null)
    try{setResult(await post('schedule',payload(algorithm)))}catch(e){setError(e.message)}finally{setBusy('')}
  }
  async function compare(e){
    if(!e.currentTarget.form.reportValidity())return
    setBusy('compare');setError('');setComparison(null)
    try {
      const rows=await Promise.all(algorithms.map(async ([a,name])=>({name,a,...await post('schedule',payload(a))})))
      setComparison(rows)
    } catch(e){setError(e.message)}finally{setBusy('')}
  }
  const priorityShown=algorithm.startsWith('PRIORITY')
  return <div>
    <PageHeading title="CPU scheduling" description="Process workload, execution timeline and comparative scheduling metrics."/>
    <div className="workbench"><form className="panel configuration" onSubmit={run}>
      <fieldset disabled={!!busy}>
        <div className="panel-head"><h2>Workload</h2><button type="button" className="secondary" onClick={()=>{setProcesses(sample);setQuantum('2');setAlgorithm('FCFS');clear()}}>Reset</button></div>
        <div className="controls"><label>Scheduling algorithm<select value={algorithm} onChange={e=>{setAlgorithm(e.target.value);clear()}}>{algorithms.map(([a,name])=><option key={a} value={a}>{name}</option>)}</select></label>
        <label>RR quantum<input type="number" value={quantum} onChange={e=>{setQuantum(e.target.value);clear()}} min="1" max="100" required/></label></div>
        <div className="scroll"><table><thead><tr><th>Process</th><th>Arrival</th><th>Burst</th><th>Priority</th><th></th></tr></thead><tbody>
          {processes.map((p,i)=><tr key={i}><td><span className="dot" style={{background:colors[i%colors.length]}}/>P{i+1}</td>{[['arrival',0,1000],['burst',1,100],['priority',0,100]].map(([key,min,max])=><td key={key}><input aria-label={`P${i+1} ${key}`} type="number" min={min} max={max} required value={p[key]} onChange={e=>change(i,key,e.target.value)}/></td>)}<td><button type="button" className="secondary small" disabled={processes.length===1} onClick={()=>{setProcesses(old=>old.filter((_,k)=>k!==i));clear()}}>Remove</button></td></tr>)}
        </tbody></table></div>
        <p className="hint">{priorityShown?'Lower priority numbers execute first.':'Priority values are used when comparing priority algorithms.'} Arrival 0–1000; burst 1–100.</p>
        <div className="actions"><button type="button" className="secondary" disabled={processes.length>=20} onClick={()=>{setProcesses(old=>[...old,{arrival:'0',burst:'1',priority:'0'}]);clear()}}>+ Add process</button><button type="button" className="secondary" onClick={compare}>{busy==='compare'?'Comparing…':'Compare all six'}</button><button type="submit">{busy==='sim'?'Simulating…':'Run simulation'}</button></div>
      </fieldset>
    </form>
    <div className="results-column"><ErrorNotice error={error}/>
    {result && <section className="panel" aria-live="polite">
      <div className="panel-head"><h2>Execution results</h2><span className="tag">{algorithms.find(([a])=>a===result.algorithm)?.[1]}</span></div>
      <div className="metrics"><Metric label="Average waiting" value={result.averageWaiting.toFixed(2)}/><Metric label="Average turnaround" value={result.averageTurnaround.toFixed(2)}/><Metric label="Average response" value={result.averageResponse.toFixed(2)}/><Metric label="CPU utilization" value={result.cpuUtilization.toFixed(1)} unit="%"/><Metric label="Total time" value={result.totalTime}/></div>
      <h3>Execution timeline</h3><Timeline result={result}/>
      <div className="scroll"><table><thead><tr>{['PID','AT','BT','CT','TAT','WT','RT'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{result.processes.map(p=><tr key={p.id}><td>P{p.id}</td>{['arrival','burst','completion','turnaround','waiting','response'].map(k=><td key={k}>{p[k]}</td>)}</tr>)}</tbody></table></div>
      <p className="hint">AT: arrival · BT: burst · CT: completion · TAT: turnaround · WT: waiting · RT: response.</p>
    </section>}
    {!result && !error && <EmptyState text={busy?'Calculating workload…':'Run the workload to see execution results.'}/>}
    </div></div>
    {comparison && <section className="panel"><h2>Algorithm comparison</h2><p className="hint">Average waiting time (lower is better). Same workload, no context-switch overhead.</p>
      {comparison.map(r=><div className="bar-row" key={r.a}><span>{r.name}</span><div className="bar-track"><div style={{width:`${r.averageWaiting/Math.max(1,...comparison.map(x=>x.averageWaiting))*100}%`}}/></div><strong>{r.averageWaiting.toFixed(2)}</strong></div>)}
      <div className="scroll"><table><thead><tr><th>Algorithm</th><th>Avg. WT</th><th>Avg. TAT</th><th>Avg. RT</th></tr></thead><tbody>{comparison.map(r=><tr key={r.a}><td>{r.name}</td>{['averageWaiting','averageTurnaround','averageResponse'].map(k=><td key={k}>{r[k].toFixed(2)}</td>)}</tr>)}</tbody></table></div>
    </section>}

  </div>
}
