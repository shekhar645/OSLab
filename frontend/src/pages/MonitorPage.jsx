import {useEffect,useState} from 'react'
import {Metric,ErrorNotice,PageHeading,EmptyState} from '../components/Shared'
const publicDemo=import.meta.env.VITE_PUBLIC_DEMO === 'true'
function gib(bytes){return (bytes/1073741824).toFixed(2)}
function Spark({values}){
  return <div className="spark" aria-label="Recent CPU utilization samples">{values.map((v,i)=><div className="spark-slot" key={i}><div title={v.toFixed(1)+'%'} style={{height:Math.max(2,v)+'%'}}/></div>)}</div>
}
export default function MonitorPage({active}){
  const [snapshot,setSnapshot]=useState(null),[history,setHistory]=useState([]),[error,setError]=useState('')
  const [live,setLive]=useState(true),[refresh,setRefresh]=useState(0),[query,setQuery]=useState(''),[sort,setSort]=useState('threads'),[limit,setLimit]=useState(40)
  useEffect(()=>{
    if(!active || publicDemo)return
    let cancel=false,timer
    const controller=new AbortController()
    async function load(){
      try{
        const response=await fetch('/api/system',{signal:controller.signal})
        if(!response.ok)throw new Error(await response.text()||'Monitor unavailable.')
        const data=await response.json()
        if(cancel)return
        setSnapshot(data);setHistory(old=>[...old.slice(-29),data.cpuPercent]);setError('')
      }catch(e){if(!cancel)setError(e.message)}
      if(!cancel&&live)timer=setTimeout(load,1800)
    }
    load()
    return()=>{cancel=true;clearTimeout(timer);controller.abort()}
  },[active,live,refresh])
  if(publicDemo)return <div><PageHeading title="System monitor" description="Native process enumeration, CPU utilization and memory monitoring."/><section className="panel"><h2>Available in the local application</h2><p className="hint">For privacy, the public demo does not reveal the hosting server's processes or system information. Clone OSLab and run its C++ backend locally to use the live system monitor on your own Windows or Linux computer.</p></section></div>
  const sorted=snapshot?.processes.filter(p=>p.name.toLowerCase().includes(query.toLowerCase())||String(p.pid).includes(query)).sort((a,b)=>sort==='name'?a.name.localeCompare(b.name):sort==='pid'?a.pid-b.pid:b.threads-a.threads)||[]
  const used=snapshot?snapshot.totalBytes-snapshot.availableBytes:0
  const pct=snapshot&&snapshot.totalBytes?100*used/snapshot.totalBytes:0
  return <div><PageHeading title="System monitor" description="Read-only native operating system data. Process information stays on your computer."/>
    <div className="panel"><div className="panel-head"><h2>Live system telemetry</h2><div className="compact-actions"><span className="native-label">{snapshot?.platform||'Local system'}</span><button className="secondary small" onClick={()=>setLive(x=>!x)}>{live?'Pause polling':'Resume polling'}</button><button className="secondary small" onClick={()=>setRefresh(x=>x+1)}>Refresh</button></div></div>
      <ErrorNotice error={error}/>
      {snapshot?<><div className="metrics"><Metric label="CPU utilization" value={snapshot.cpuPercent.toFixed(1)} unit="%"/><Metric label="RAM used" value={gib(used)} unit=" GiB"/><Metric label="RAM total" value={gib(snapshot.totalBytes)} unit=" GiB"/><Metric label="Logical processors" value={snapshot.logicalCpus}/><Metric label="Uptime" value={(snapshot.uptimeSeconds/3600).toFixed(1)} unit=" h"/></div>
        <div className="telemetry-grid"><div><h3>CPU history</h3><Spark values={history}/><p className="hint">Recent samples, one approximately every 2 seconds.</p></div><div><h3>Physical memory</h3><div className="memory-meter"><div style={{width:pct+'%'}}/></div><div className="meter-labels"><span>{gib(used)} GiB used</span><strong>{pct.toFixed(1)}%</strong><span>{gib(snapshot.availableBytes)} GiB available</span></div></div></div></>:!error&&<EmptyState text="Reading the native operating system…"/>}
    </div>
    {snapshot&&<section className="panel"><div className="panel-head"><h2>Running processes</h2><span className="quiet">{snapshot.processes.length} visible processes</span></div><div className="controls"><label>Search PID or executable<input type="search" placeholder="Search processes" value={query} onChange={e=>{setQuery(e.target.value);setLimit(40)}}/></label><label>Sort by<select value={sort} onChange={e=>setSort(e.target.value)}><option value="threads">Thread count</option><option value="name">Process name</option><option value="pid">PID</option></select></label></div>
      <div className="scroll trace-table"><table><thead><tr><th>Executable</th><th>PID</th><th>Parent PID</th><th>Threads</th></tr></thead><tbody>{sorted.slice(0,limit).map(p=><tr key={p.pid}><td>{p.name}</td><td>{p.pid}</td><td>{p.parent}</td><td>{p.threads}</td></tr>)}</tbody></table></div>
      {sorted.length>limit&&<div className="actions"><button className="secondary" onClick={()=>setLimit(x=>x+40)}>Show more ({sorted.length-limit} remaining)</button></div>}
    </section>}
  </div>
}
