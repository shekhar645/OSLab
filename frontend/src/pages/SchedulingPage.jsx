import {useEffect,useRef,useState} from 'react'
import {post} from '../services/api'
import {ErrorNotice,EmptyState} from '../components/Shared'

const algorithms=[
  ['FCFS','First come, first served'],['SJF','Shortest job first'],['SRTF','Shortest remaining time first'],
  ['RR','Round robin'],['PRIORITY','Priority · non-preemptive'],['PRIORITY_PREEMPTIVE','Priority · preemptive']
]
const presets={
  sample:{name:'Sample',rows:[[0,5,2],[1,3,1],[2,2,0]]},
  interactive:{name:'Interactive workload',rows:[[0,8,3],[1,2,0],[2,1,1],[4,3,1],[5,2,2]]},
  batch:{name:'Batch workload',rows:[[0,12,1],[0,7,2],[1,15,0],[3,9,3]]},
  idle:{name:'Idle gaps',rows:[[3,3,1],[9,2,0],[15,4,2]]}
}
const colors=['#167f82','#466fbd','#8a68b0','#b27840','#b45f76','#397f63','#8174b1','#607f9b']
const getRows=id=>presets[id].rows.map(([arrival,burst,priority])=>({arrival:String(arrival),burst:String(burst),priority:String(priority)}))
const label=id=>algorithms.find(([a])=>a===id)?.[1]||id
const color=id=>id?colors[(id-1)%colors.length]:'#677584'
function ticks(total){
  if(total<=0)return [0]
  const spacing=Math.max(1,Math.ceil(total/7))
  const points=[]
  for(let t=0;t<total;t+=spacing)points.push(t)
  points.push(total)
  return points
}

function ExecutionTrace({result,active}){
  const [cursor,setCursor]=useState(result.totalTime)
  const [playing,setPlaying]=useState(false)
  const [speed,setSpeed]=useState('1')
  const finished=cursor>=result.totalTime
  useEffect(()=>{
    if(!playing||finished||!active)return
    const timer=setInterval(()=>setCursor(c=>Math.min(result.totalTime,c+Math.max(.10,result.totalTime/160)*Number(speed))),40)
    return()=>clearInterval(timer)
  },[playing,finished,result.totalTime,speed,active])
  const total=result.totalTime
  const current=result.timeline.find(s=>cursor>=s.start&&cursor<s.end)
  const position=t=>100*t/total
  const axis=ticks(total)
  const marker=<span className="trace-cursor" style={{left:position(cursor)+'%'}}/>
  const duration=(start,end)=>({left:position(start)+'%',width:position(end-start)+'%'})
  const sliceState=s=>cursor<=s.start?'future':cursor<s.end?'executing':''
  const processes=[...result.processes].sort((a,b)=>a.id-b.id)
  return <div className="execution-trace">
    <div className="trace-toolbar">
      <div className="trace-controls">
        <button className="primary-action" type="button" onClick={()=>{if(finished){setCursor(0);setPlaying(true)}else setPlaying(x=>!x)}}>{playing&&!finished?'Ⅱ Pause':'▶ Play'}</button>
        <button className="secondary" type="button" onClick={()=>{setPlaying(false);setCursor(0)}}>Restart</button>
        <label className="speed-select">Speed<select aria-label="Replay speed" value={speed} onChange={e=>setSpeed(e.target.value)}><option value="0.5">0.5×</option><option value="1">1×</option><option value="2">2×</option><option value="4">4×</option></select></label>
      </div>
      <div className="trace-state" aria-live="off"><span className={'status-dot '+(playing&&!finished?'online':'')}/>{finished?'Simulation complete':current?.id?'Executing P'+current.id:'CPU idle'}<b>t = {cursor.toFixed(1)}</b></div>
    </div>
    <div className="trace-scroll">
      <div className="trace-chart" style={{width:Math.max(530,total*17+76)}}>
        <div className="trace-axis"><span className="lane-label">TIME</span><div className="axis-plot">{axis.map(t=><span key={t} className={'axis-number '+(t===total?'axis-end':'')} style={{left:position(t)+'%'}}>{t}</span>)}</div></div>
        <div className="trace-lane cpu-lane"><span className="lane-label">CPU</span><div className="lane-plot">
          {axis.map(t=><span key={t} className="grid-line" style={{left:position(t)+'%'}}/>)}
          {result.timeline.map((s,i)=><div key={i} className={'trace-segment '+sliceState(s)} style={{...duration(s.start,s.end),background:color(s.id)}} title={`${s.id?'P'+s.id:'Idle'} · ${s.start}–${s.end}`}><strong>{s.id?'P'+s.id:'Idle'}</strong>{(s.end-s.start)/total>.055&&<small>{s.start}–{s.end}</small>}</div>)}
          {marker}
        </div></div>
        {processes.map(p=><div className="trace-lane process-lane" key={p.id}><span className="lane-label"><i style={{background:color(p.id)}}/>P{p.id}</span><div className="lane-plot">
          {axis.map(t=><span key={t} className="grid-line" style={{left:position(t)+'%'}}/>)}
          <div className="process-life" style={duration(p.arrival,p.completion)} title={`P${p.id} arrival ${p.arrival}, completion ${p.completion}`}/>
          {result.timeline.filter(s=>s.id===p.id).map((s,i)=><div className={'lane-execution '+sliceState(s)} key={i} style={{...duration(s.start,s.end),background:color(p.id)}} title={`P${p.id}: ${s.start}–${s.end}`}/>)}
          {marker}
        </div></div>)}
      </div>
    </div>
    <div className="trace-bottom"><div className="trace-legend"><span><i className="legend-run"/>Running</span><span><i className="legend-wait"/>Waiting</span><span><i className="legend-cursor"/>Playback head</span></div><label className="trace-scrub"><span>Scrub time</span><input aria-label="Simulation time" type="range" min="0" max={total} step=".1" value={cursor} onChange={e=>{setPlaying(false);setCursor(Number(e.target.value))}}/></label></div>
  </div>
}

export default function SchedulingPage({active}){
  const [processes,setProcesses]=useState(()=>getRows('sample'))
  const [preset,setPreset]=useState('sample')
  const [algorithm,setAlgorithm]=useState('FCFS')
  const [quantum,setQuantum]=useState('2')
  const [result,setResult]=useState(null)
  const [comparison,setComparison]=useState(null)
  const [busy,setBusy]=useState('sim')
  const [dirty,setDirty]=useState(false)
  const [runId,setRunId]=useState(0)
  const [error,setError]=useState('')
  const form=useRef(null)
  useEffect(()=>{
    let live=true
    post('schedule',{algorithm:'FCFS',quantum:2,processes:getRows('sample').map(p=>({arrival:Number(p.arrival),burst:Number(p.burst),priority:Number(p.priority)}))})
      .then(data=>{if(live){setResult(data);setDirty(false)}})
      .catch(e=>{if(live)setError(e.message)})
      .finally(()=>{if(live)setBusy('')})
    return()=>{live=false}
  },[])
  function clear(){setDirty(true);setComparison(null);setError('')}
  function change(i,key,value){setProcesses(old=>old.map((p,k)=>i===k?{...p,[key]:value}:p));setPreset('custom');clear()}
  function selectPreset(id){if(id!=='custom'){setProcesses(getRows(id));setPreset(id);clear()}}
  function payload(a){return {algorithm:a,quantum:Number(quantum),processes:processes.map(p=>({arrival:Number(p.arrival),burst:Number(p.burst),priority:Number(p.priority)}))}}
  async function run(e){
    e.preventDefault();setBusy('sim');setError('')
    try{setResult(await post('schedule',payload(algorithm)));setDirty(false);setRunId(x=>x+1)}
    catch(e){setError(e.message)}finally{setBusy('')}
  }
  async function compare(){
    if(!form.current?.reportValidity())return
    setBusy('compare');setError('');setComparison(null)
    try{setComparison(await Promise.all(algorithms.map(async([a,name])=>({a,name,...await post('schedule',payload(a))}))))}
    catch(e){setError(e.message)}finally{setBusy('')}
  }
  function exportCsv(){
    if(!result)return
    const rows=[['PID','Arrival','Burst','Start','Completion','Turnaround','Waiting','Response'],...result.processes.map(p=>['P'+p.id,p.arrival,p.burst,p.start,p.completion,p.turnaround,p.waiting,p.response])]
    const url=URL.createObjectURL(new Blob([rows.map(r=>r.join(',')).join('\n')],{type:'text/csv;charset=utf-8'}))
    const link=document.createElement('a');link.href=url;link.download='oslab-'+result.algorithm.toLowerCase()+'.csv';link.click()
    setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  const metrics=result?[['Avg. waiting',result.averageWaiting.toFixed(2),'time units'],['Avg. turnaround',result.averageTurnaround.toFixed(2),'time units'],['Avg. response',result.averageResponse.toFixed(2),'time units'],['CPU utilization',result.cpuUtilization.toFixed(1),'%'],['Completion',result.totalTime,'time units']]:[['Avg. waiting','—','time units'],['Avg. turnaround','—','time units'],['Avg. response','—','time units'],['CPU utilization','—','%'],['Completion','—','time units']]
  return <div className="cpu-page">
    <header className="cpu-heading"><div><h1>CPU scheduling</h1><p>Configure workloads and analyze execution, latency and utilization.</p></div><div className="header-actions"><button type="button" className="secondary" disabled={!result||dirty} onClick={exportCsv}>Export CSV</button><button type="submit" form="cpu-workload" disabled={!!busy} className="primary-action">{busy==='sim'?'Running…':'▶ Run simulation'}</button></div></header>
    <ErrorNotice error={error}/>
    <section className="stat-strip" aria-label="Scheduling metrics">{metrics.map(([name,value,unit])=><div key={name} className="standalone-stat"><span>{name}</span><div><strong>{value}</strong><small>{unit}</small></div></div>)}</section>
    <section className="panel trace-panel">
      <div className="trace-panel-heading"><div><h2>Execution trace</h2><p>{result?label(result.algorithm)+' · '+result.processes.length+' processes · single CPU':'Waiting for simulation'}</p></div>{busy==='sim'?<span className="data-state" role="status">Calculating…</span>:dirty?<span className="data-state stale" role="status">Workload changed — run simulation</span>:result&&<span className="data-state"><i/>Completed</span>}</div>
      {result?<ExecutionTrace key={runId} result={result} active={active}/>:<EmptyState text={busy?'Calculating workload…':'Run the workload to inspect its execution trace.'}/>}
    </section>
    <div className="cpu-lower">
      <form className="panel workload-editor" id="cpu-workload" ref={form} onSubmit={run}><fieldset disabled={!!busy}>
        <div className="panel-head"><h2>Workload editor</h2><button type="button" className="secondary small" onClick={()=>{setProcesses(getRows('sample'));setPreset('sample');setQuantum('2');setAlgorithm('FCFS');clear()}}>Reset</button></div>
        <div className="controls workload-settings"><label>Workload preset<select value={preset} onChange={e=>selectPreset(e.target.value)}>{Object.entries(presets).map(([id,p])=><option key={id} value={id}>{p.name}</option>)}<option value="custom" disabled>Custom</option></select></label><label>Algorithm<select value={algorithm} onChange={e=>{setAlgorithm(e.target.value);clear()}}>{algorithms.map(([a,n])=><option key={a} value={a}>{n}</option>)}</select></label><label>RR quantum<input type="number" min="1" max="100" required value={quantum} onChange={e=>{setQuantum(e.target.value);clear()}}/></label></div>
        <div className="scroll"><table className="workload-table"><thead><tr><th>Process</th><th>Arrival</th><th>Burst</th><th>Priority</th><th></th></tr></thead><tbody>{processes.map((p,i)=><tr key={i}><td><span className="dot" style={{background:color(i+1)}}/>P{i+1}</td>{[['arrival',0,1000],['burst',1,100],['priority',0,100]].map(([key,min,max])=><td key={key}><input aria-label={`P${i+1} ${key}`} type="number" min={min} max={max} required value={p[key]} onChange={e=>change(i,key,e.target.value)}/></td>)}<td><button type="button" className="icon-button" title={'Remove process '+(i+1)} aria-label={'Remove process '+(i+1)} disabled={processes.length===1} onClick={()=>{setProcesses(old=>old.filter((_,j)=>j!==i));setPreset('custom');clear()}}>×</button></td></tr>)}</tbody></table></div>
        <div className="actions workload-actions"><button type="button" className="secondary" disabled={processes.length>=20} onClick={()=>{setProcesses(old=>[...old,{arrival:'0',burst:'1',priority:'0'}]);setPreset('custom');clear()}}>+ Add process</button><button type="button" className="secondary compare-action" onClick={compare}>{busy==='compare'?'Comparing…':'Compare all six'}</button><button type="submit" className="primary-action">Run</button></div>
        <p className="hint">Lower priority numbers run first. Quantum applies to Round Robin.</p>
      </fieldset></form>
      <section className="panel process-metrics"><div className="panel-head"><h2>Process metrics</h2>{result&&<span className="quiet">{result.processes.length} completed</span>}</div>
        {result?<><div className="scroll"><table><thead><tr>{['PID','AT','BT','CT','TAT','WT','RT'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{[...result.processes].sort((a,b)=>a.id-b.id).map(p=><tr key={p.id}><td><span className="dot" style={{background:color(p.id)}}/>P{p.id}</td>{['arrival','burst','completion','turnaround','waiting','response'].map(k=><td key={k}>{p[k]}</td>)}</tr>)}</tbody></table></div>
        <p className="hint">AT arrival · BT burst · CT completion · TAT turnaround · WT waiting · RT response</p></>:<EmptyState text="Process results are shown here after simulation."/>}
      </section>
    </div>
    {comparison&&<section className="panel comparison-panel"><div className="panel-head"><h2>Algorithm comparison</h2><span className="quiet">Same workload · Lower latency is better</span></div>
      <div className="comparison-layout"><div><h3>Average waiting time</h3>{[...comparison].sort((a,b)=>a.averageWaiting-b.averageWaiting).map(r=><div className="bar-row" key={r.a}><span>{r.name}</span><div className="bar-track"><div style={{width:`${r.averageWaiting/Math.max(1,...comparison.map(x=>x.averageWaiting))*100}%`}}/></div><strong>{r.averageWaiting.toFixed(2)}</strong></div>)}</div><div className="scroll"><table><thead><tr><th>Algorithm</th><th>Avg. WT</th><th>Avg. TAT</th><th>Avg. RT</th></tr></thead><tbody>{comparison.map(r=><tr key={r.a}><td>{r.name}</td>{['averageWaiting','averageTurnaround','averageResponse'].map(k=><td key={k}>{r[k].toFixed(2)}</td>)}</tr>)}</tbody></table></div></div>
    </section>}
  </div>
}
