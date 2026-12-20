import { useEffect, useState } from 'react'
import SchedulingPage from './pages/SchedulingPage'
import MemoryPage from './pages/MemoryPage'
import DiskPage from './pages/DiskPage'

const tabs=[['cpu','CPU Scheduling'],['memory','Virtual Memory'],['disk','Disk Scheduling']]
function App(){
  const [active,setActive]=useState('cpu')
  const [status,setStatus]=useState('Checking')
  useEffect(()=>{
    let live=true
    async function check(){
      try{
        const r=await fetch('/api/health')
        if(!r.ok) throw new Error('Offline')
        const data=await r.json()
        if(live) setStatus(data.status==='ok'?'Connected':'Offline')
      }catch{if(live)setStatus('Offline')}
    }
    check(); const interval=setInterval(check,5000)
    return()=>{live=false;clearInterval(interval)}
  },[])
  return <div className="app-shell">
    <aside className="sidebar"><div className="brand"><div className="brand-icon"><span></span><span></span><span></span><span></span></div><div><strong>OSLab</strong><small>Systems simulation</small></div></div>
      <nav aria-label="Modules">{tabs.map(([id,name])=><button key={id} className={'nav-item '+(active===id?'active':'')} aria-current={active===id?'page':undefined} onClick={()=>setActive(id)}>{name}</button>)}</nav>
      <div className="connection"><span className={'status-dot '+(status==='Connected'?'online':'')}/><div><strong>C++ engine</strong><small>{status}</small></div></div>
    </aside>
    <main className="content">
      <div hidden={active!=='cpu'}><SchedulingPage/></div>
      <div hidden={active!=='memory'}><MemoryPage/></div>
      <div hidden={active!=='disk'}><DiskPage/></div>
    </main>
  </div>
}
export default App
