import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {HashRouter,NavLink,Navigate,Route,Routes} from 'react-router-dom';
import {AudioLines,Phone,LayoutDashboard,FileText,Radio} from 'lucide-react';
import {seed} from './demo.mjs';
import Telephony from './telephony';
import './style.css';
const pages=import.meta.glob('./{campaigns,outcomes}.tsx',{eager:true}) as Record<string,any>;
const storageKey='voice-platform-demo:v1';
function initial(){try{const local=localStorage.getItem(storageKey);return local?{...seed,...JSON.parse(local)}:seed;}catch{return seed;}}
function Pending(){return <section className="panel"><h1>Экран в разработке</h1><p>На этой версии доступен экран «Телефония и очередь».</p></section>;}
const Campaigns=pages['./campaigns.tsx']?.default??Pending;
const Results=pages['./outcomes.tsx']?.Results??Pending;
const CallLog=pages['./outcomes.tsx']?.CallLog??Pending;
function App(){
 const [data,setData]=useState<any>(initial),[campaignId,setCampaignId]=useState('agro');
 useEffect(()=>{try{localStorage.setItem(storageKey,JSON.stringify(data));}catch{/* Storage may be disabled. */}},[data]);
 const current=data.campaigns.some((c:any)=>c.id===campaignId)?campaignId:data.campaigns[0]?.id??'';
 const props={data,setData,campaignId:current,setCampaignId};
 const nav=[['/campaigns','Агенты и кампании',AudioLines],['/telephony','Телефония и очередь',Phone],['/results','Результаты',LayoutDashboard],['/calls','Журнал звонков',FileText]] as const;
 return <HashRouter><div className="app"><aside><div className="brand"><Radio size={22}/> Voice AI <small>Platform</small></div><nav aria-label="Основная навигация">{nav.map(([to,label,Icon])=><NavLink key={to} to={to}><Icon size={17}/><span>{label}</span></NavLink>)}</nav><div className="aside-note">Демо · синтетические данные</div></aside><div className="workspace"><header><label>Кампания<select aria-label="Активная кампания" value={current} onChange={e=>setCampaignId(e.target.value)}>{!current&&<option value="">Не выбрана</option>}{data.campaigns.map((c:any)=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><span className="badge warn">Без исходящих звонков</span></header><main><Routes><Route path="/" element={<Navigate to="/campaigns" replace/>}/><Route path="/campaigns/*" element={<Campaigns {...props}/>}/><Route path="/telephony" element={<Telephony {...props}/>}/><Route path="/results" element={<Results {...props}/>}/><Route path="/calls" element={<CallLog {...props}/>}/><Route path="*" element={<Navigate to="/campaigns" replace/>}/></Routes></main></div></div></HashRouter>;
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
