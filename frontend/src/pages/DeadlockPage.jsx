import { useState } from 'react'
import StepPlayer from '../components/StepPlayer'
import { post } from '../services/api'
import { Metric,ErrorNotice,PageHeading,EmptyState } from '../components/Shared'
const initialA=[[0,1,0],[2,0,0],[3,0,2],[2,1,1],[0,0,2]]
const initialM=[[7,5,3],[3,2,2],[9,0,2],[2,2,2],[4,3,3]]
const initialV=[3,3,2]
const vec=v=>v.join('  ·  ')
export default function DeadlockPage({active}){
  const [a,setA]=useState(initialA),[m,setM]=useState(initialM),[v,setV]=useState(initialV)
  const [result,setResult]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[index,setIndex]=useState(0)
  function clear(){setResult(null);setError('');setIndex(0)}
  function update(set,i,j,value){set(old=>old.map((row,x)=>x===i?row.map((n,y)=>y===j?value:n):row));clear()}
  function reset(){setA(initialA);setM(initialM);setV(initialV);clear()}
  async function run(e){e.preventDefault();setBusy(true);clear()
    try{setResult(await post('banker',{allocation:a.map(row=>row.map(Number)),maximum:m.map(row=>row.map(Number)),available:v.map(Number)}))}catch(e){setError(e.message)}finally{setBusy(false)}
  }
  return <div><PageHeading title="Deadlock avoidance" description="Banker's safety algorithm for multi-resource allocation states."/>
    <div className="workbench workbench-balanced">
      <form className="panel configuration" onSubmit={run}><fieldset disabled={busy}>
      <div className="panel-head"><h2>Resource state</h2><button type="button" className="secondary small" onClick={reset}>Reset</button></div>
      <div className="compact-actions">
        <button className="secondary small" type="button" disabled={a.length>=12} onClick={()=>{setA(old=>[...old,v.map(()=>0)]);setM(old=>[...old,v.map(()=>0)]);clear()}}>+ Process</button>
        <button className="secondary small" type="button" disabled={a.length===1} onClick={()=>{setA(old=>old.slice(0,-1));setM(old=>old.slice(0,-1));clear()}}>− Process</button>
        <button className="secondary small" type="button" disabled={v.length>=8} onClick={()=>{setV(old=>[...old,0]);setA(old=>old.map(r=>[...r,0]));setM(old=>old.map(r=>[...r,0]));clear()}}>+ Resource</button>
        <button className="secondary small" type="button" disabled={v.length===1} onClick={()=>{setV(old=>old.slice(0,-1));setA(old=>old.map(r=>r.slice(0,-1)));setM(old=>old.map(r=>r.slice(0,-1)));clear()}}>− Resource</button>
      </div>
      <h3>Available resources</h3><div className="resources">{v.map((x,j)=><label key={j}>R{j+1}<input type="number" min="0" max="10000" required value={x} onChange={e=>{setV(old=>old.map((n,k)=>k===j?e.target.value:n));clear()}}/></label>)}</div>
      {[[a,setA,'Allocation'],[m,setM,'Maximum demand']].map(([matrix,set,title])=><div key={title}><h3>{title}</h3><div className="scroll"><table className="matrix"><thead><tr><th>PID</th>{v.map((_,j)=><th key={j}>R{j+1}</th>)}</tr></thead><tbody>{matrix.map((row,i)=><tr key={i}><td>P{i+1}</td>{row.map((x,j)=><td key={j}><input aria-label={`${title} P${i+1} R${j+1}`} type="number" required min="0" max="10000" value={x} onChange={e=>update(set,i,j,e.target.value)}/></td>)}</tr>)}</tbody></table></div></div>)}
      <div className="actions"><button type="submit">{busy?'Checking…':'Check safety'}</button></div>
      </fieldset></form>
      <div className="results-column"><ErrorNotice error={error}/>{result?<section className="panel">
      <h2>Safety analysis</h2><div className={'decision '+(result.safe?'safe':'unsafe')}><strong>{result.safe?'Safe state':'Unsafe state'}</strong><span>{result.safe?'All processes can finish in a valid sequence.':'No complete safe sequence exists for these maximum claims. This does not prove an actual deadlock.'}</span></div>
      <div className="metrics"><Metric label="Can finish" value={result.sequence.length}/><Metric label="Unfinished" value={result.unfinished.length}/></div>
      <h3>{result.safe?'Safe sequence':'Partial sequence'}</h3><div className="sequence">{result.sequence.length?result.sequence.map((p,i)=><div className="chip" key={p}>{i>0?'→ ':''}P{p+1}</div>):<span>None</span>}</div>
      {!!result.unfinished.length&&<p className="fault">Unfinished: {result.unfinished.map(p=>'P'+(p+1)).join(', ')}</p>}
      <h3>Need matrix (maximum − allocation)</h3><div className="scroll"><table><thead><tr><th>PID</th>{v.map((_,j)=><th key={j}>R{j+1}</th>)}</tr></thead><tbody>{result.need.map((row,i)=><tr key={i}><td>P{i+1}</td>{row.map((x,j)=><td key={j}>{x}</td>)}</tr>)}</tbody></table></div>
      <h3>Resource release trace</h3>
      {result.steps.length>0&&<><StepPlayer index={index} count={result.steps.length} onChange={setIndex} caption="Release" active={active}/><p className="trace-highlight" key={index}>P{result.steps[index].process+1} finishes. Available work: {vec(result.steps[index].before)} → {vec(result.steps[index].after)}</p></>}<div className="scroll"><table><thead><tr><th>Process</th><th>Work before</th><th>Work after</th></tr></thead><tbody>{result.steps.map((s,i)=><tr key={s.process} className={i===index?'selected':''}><td>P{s.process+1}</td><td>{vec(s.before)}</td><td>{vec(s.after)}</td></tr>)}</tbody></table></div>
      </section>:!error&&<EmptyState text="Check safety to inspect a safe or unsafe resource state."/>}</div>
    </div>
  </div>
}
