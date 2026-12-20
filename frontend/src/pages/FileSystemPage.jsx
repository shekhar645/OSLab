import {useState} from 'react'
import {post} from '../services/api'
import {Metric,ErrorNotice,PageHeading,EmptyState} from '../components/Shared'
import StepPlayer from '../components/StepPlayer'
const sample='mkdir /docs\ncreate /docs/readme.txt 5\ncreate /docs/data.bin 8\nmkdir /archive\ncreate /archive/log.txt 4\ndelete /docs/readme.txt\ncreate /archive/results.csv 6'
const colors=['#477eae','#6b8f7a','#a77d56','#8276a4','#ad6d74','#577c89']
function parse(text,max){const lines=text.trim().split(/\n/).filter(x=>x.trim());if(!lines.length||lines.length>60)throw new Error('Enter 1–60 operations.')
  return lines.map((line,i)=>{const [operation,path,size,...extra]=line.trim().split(/\s+/)
    if(!['mkdir','create','delete','rmdir'].includes(operation)||!path||extra.length||
       (operation==='create'&&(!/^\d+$/.test(size||'')||Number(size)<1||Number(size)>max))||
       (operation!=='create'&&size!==undefined))throw new Error('Invalid operation on line '+(i+1))
    return {operation,path,size:operation==='create'?Number(size):0}
  })
}
export default function FileSystemPage({active}){
  const [total,setTotal]=useState('32'),[policy,setPolicy]=useState('CONTIGUOUS'),[events,setEvents]=useState(sample)
  const [result,setResult]=useState(null),[index,setIndex]=useState(0),[error,setError]=useState(''),[busy,setBusy]=useState(false)
  function clear(){setResult(null);setIndex(0);setError('')}
  async function run(e){e.preventDefault();setBusy(true);clear()
    try{setResult(await post('filesystem',{total:Number(total),policy,events:parse(events,Number(total))}))}catch(e){setError(e.message)}finally{setBusy(false)}
  }
  const step=result?.steps[index]
  const names=result?[...new Set(result.steps.flatMap(s=>s.files.map(f=>f.path)))]:[]
  return <div><PageHeading title="File system" description="Simulated directories, file creation, deletion and block allocation."/>
    <div className="workbench"><form className="panel configuration" onSubmit={run}><fieldset disabled={busy}>
      <div className="panel-head"><h2>Disk configuration</h2><button className="secondary small" type="button" onClick={()=>{setTotal('32');setPolicy('CONTIGUOUS');setEvents(sample);clear()}}>Reset</button></div>
      <div className="controls"><label>Disk blocks<input type="number" min="4" max="256" required value={total} onChange={e=>{setTotal(e.target.value);clear()}}/></label><label>Allocation policy<select value={policy} onChange={e=>{setPolicy(e.target.value);clear()}}><option value="CONTIGUOUS">Contiguous</option><option value="LINKED">Linked</option><option value="INDEXED">Indexed</option></select></label></div>
      <label>File operations<textarea value={events} rows={10} required spellCheck={false} className="code-input" onChange={e=>{setEvents(e.target.value);clear()}}/></label>
      <p className="hint">Commands: <code>mkdir /docs</code>, <code>create /docs/a.txt 5</code>, <code>delete /docs/a.txt</code>, <code>rmdir /docs</code>. Sizes are data blocks; indexed files use one additional index block.</p>
      <div className="actions"><button type="submit">{busy?'Simulating…':'Run file operations'}</button></div>
    </fieldset></form><div className="results-column"><ErrorNotice error={error}/>
    {step?<section className="panel"><div className="panel-head"><h2>Disk block map</h2><span className="quiet">Simulation only</span></div>
      <div className="metrics"><Metric label="Files" value={step.files.length}/><Metric label="Directories" value={step.directories.length}/><Metric label="Used blocks" value={step.blocks.filter(b=>b.owner).length}/><Metric label="Free blocks" value={step.blocks.filter(b=>!b.owner).length}/></div>
      <StepPlayer index={index} count={result.steps.length} onChange={setIndex} caption="Operation" active={active}/>
      <p className="event-status" key={index}><strong className={step.success?'hit':'fault'}>{step.success?'Success':'Rejected'}</strong> · {step.message}</p>
      <div className="disk-grid">{step.blocks.map((b,i)=><div key={i} title={`${i}: ${b.owner||'Free'}${b.index?' (index block)':''}`} className={'disk-block '+(b.owner?'allocated':'')+(b.index?' index-block':'')} style={b.owner?{background:colors[names.indexOf(b.owner)%colors.length]}:{}}>{i}{b.index?'*':''}</div>)}</div>
      <h3>Directory entries</h3><div className="directory-list">{step.directories.map(d=><span key={d}>{d}</span>)}</div>
      <h3>Allocation table</h3><div className="scroll"><table><thead><tr><th>File</th><th>Data blocks</th><th>Index</th></tr></thead><tbody>{step.files.map(f=><tr key={f.path}><td>{f.path}</td><td>{f.data.join(', ')}</td><td>{f.indexBlock>=0?f.indexBlock:'—'}</td></tr>)}</tbody></table></div>
      </section>:!error&&<EmptyState text="Run operations to inspect virtual directory entries and disk blocks."/>}
      {result&&<section className="panel"><h2>Operation history</h2><div className="scroll trace-table"><table><thead><tr><th>Step</th><th>Operation</th><th>Path</th><th>Outcome</th></tr></thead><tbody>{result.steps.map((s,i)=><tr key={i} className={i===index?'selected':''}><td><button className="secondary small" onClick={()=>setIndex(i)}>{i+1}</button></td><td>{s.operation}</td><td>{s.path}</td><td className={s.success?'hit':'fault'}>{s.success?'OK':'Rejected'}</td></tr>)}</tbody></table></div></section>}
    </div></div>
  </div>
}
