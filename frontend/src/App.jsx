import { useEffect, useState } from 'react'
import SchedulingPage from './pages/SchedulingPage'
import MemoryPage from './pages/MemoryPage'
import DiskPage from './pages/DiskPage'
import AllocationPage from './pages/AllocationPage'
import DeadlockPage from './pages/DeadlockPage'
const groups=[
  {name:'PROCESS & I/O',items:[['cpu','CPU scheduling','⌘'],['disk','Disk scheduling','▤']]},
  {name:'MEMORY & RESOURCES',items:[['allocation','Memory allocation','▥'],['memory','Virtual memory','▦'],['deadlock','Deadlock avoidance','⊕']]}
]
function App(){
  const [active,setActive]=useState('cpu')
  const [status,setStatus]=useState('Checking')
  useEffect(()=>{
    let live=true
    async function check(){
      try{
        const r=await fetch('/api/health')
        if(!r.ok)throw new Error('Offline')
        const data=await r.json()
        if(live)setStatus(data.status==='ok'?'Connected':'Offline')
      }catch{if(live)setStatus('Offline')}
    }
    check();const timer=setInterval(check,5000)
    return()=>{live=false;clearInterval(timer)}
  },[])
  const page=groups.flatMap(g=>g.items).find(([id])=>id===active)
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-icon" aria-hidden="true">OS</div><div><strong>OSLab</strong><small>Systems laboratory</small></div></div>
      <nav aria-label="Modules">{groups.map(g=><div className="nav-group" key={g.name}><p>{g.name}</p>{g.items.map(([id,name,symbol])=><button key={id} className={'nav-item '+(active===id?'active':'')} aria-current={active===id?'page':undefined} onClick={()=>setActive(id)}><span className="nav-symbol" aria-hidden="true">{symbol}</span>{name}</button>)}</div>)}</nav>
      <div className="sidebar-footer"><div className="connection"><span className={'status-dot '+(status==='Connected'?'online':'')}/><div><strong>C++ API</strong><small>{status} · :18080</small></div></div></div>
    </aside>
    <div className="main-column">
      <header className="topbar"><div className="breadcrumb">Workspace <span>/</span> {page[1]}</div><div className="top-status"><span className={'status-dot '+(status==='Connected'?'online':'')}/>{status==='Connected'?'Engine online':status==='Checking'?'Checking engine':'Engine offline'}</div></header>
      <main className="content">
        <div hidden={active!=='cpu'}><SchedulingPage/></div>
        <div hidden={active!=='memory'}><MemoryPage/></div>
        <div hidden={active!=='disk'}><DiskPage/></div>
        <div hidden={active!=='allocation'}><AllocationPage/></div>
        <div hidden={active!=='deadlock'}><DeadlockPage/></div>
      </main>
    </div>
  </div>
}
export default App
