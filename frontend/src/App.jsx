import { useEffect, useState } from 'react'
import SchedulingPage from './pages/SchedulingPage'
import MemoryPage from './pages/MemoryPage'
import DiskPage from './pages/DiskPage'
import AllocationPage from './pages/AllocationPage'
import DeadlockPage from './pages/DeadlockPage'
import ConcurrencyPage from './pages/ConcurrencyPage'
import FileSystemPage from './pages/FileSystemPage'
import MonitorPage from './pages/MonitorPage'
const groups=[
  {name:'PROCESS & I/O',items:[['cpu','CPU scheduling','⌘'],['sync','Synchronization','⇄'],['disk','Disk scheduling','▤']]},
  {name:'MEMORY & RESOURCES',items:[['allocation','Memory allocation','▥'],['memory','Virtual memory','▦'],['deadlock','Deadlock avoidance','⊕']]},
  {name:'STORAGE & SYSTEM',items:[['files','File system','▧'],['monitor','System monitor','∿']]}
]
function App(){
  const [active,setActive]=useState('cpu')
  const [status,setStatus]=useState('Checking')
  const [theme,setTheme]=useState(()=>{try{return localStorage.getItem('oslab-ui-theme-v4')==='light'?'light':'dark'}catch{return 'dark'}})
  useEffect(()=>{document.documentElement.dataset.theme=theme;try{localStorage.setItem('oslab-ui-theme-v4',theme)}catch{/* Preference is optional. */}},[theme])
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
  const pages={cpu:SchedulingPage,memory:MemoryPage,disk:DiskPage,allocation:AllocationPage,deadlock:DeadlockPage,sync:ConcurrencyPage,files:FileSystemPage,monitor:MonitorPage}
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark" aria-hidden="true"><i/><i/><i/></div><div><strong>oslab<span>.</span></strong><small>Systems workbench</small></div></div>
      <nav aria-label="Modules">{groups.map(g=><div className="nav-group" key={g.name}><p>{g.name}</p>{g.items.map(([id,name,symbol])=><button key={id} className={'nav-item '+(active===id?'active':'')} aria-current={active===id?'page':undefined} onClick={()=>setActive(id)}><span className="nav-symbol" aria-hidden="true">{symbol}</span>{name}</button>)}</div>)}</nav>
      <div className="sidebar-footer"><div className="connection"><span className={'status-dot '+(status==='Connected'?'online':'')}/><div><strong>C++ API</strong><small>{status} · :18080</small></div></div></div>
    </aside>
    <div className="main-column">
      <header className="topbar"><div className="breadcrumb"><span className="workspace-home">Workbench</span><span className="crumb-separator">/</span>{page[1]}</div><div className="topbar-actions"><button type="button" className="theme-button" onClick={()=>setTheme(t=>t==='light'?'dark':'light')}>{theme==='light'?'Dark theme':'Light theme'}</button><div className="top-status"><span className={'status-dot '+(status==='Connected'?'online':'')}/>{status==='Connected'?'Engine online':status==='Checking'?'Checking engine':'Engine offline'}</div></div></header>
      <main className="content">
        {Object.entries(pages).map(([id,Component])=><div key={id} className="module" hidden={active!==id}><Component active={active===id}/></div>)}
      </main>
    </div>
  </div>
}
export default App
