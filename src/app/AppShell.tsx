import type {ReactNode} from 'react';
import {NavLink} from 'react-router-dom';
import {AudioLines,Phone,LayoutDashboard,FileText,Radio} from 'lucide-react';
import type {CampaignRef} from '../shared/model/types';
const nav=[['/campaigns','Агенты и кампании',AudioLines],['/telephony','Телефония и очередь',Phone],['/results','Результаты',LayoutDashboard],['/calls','Журнал звонков',FileText]] as const;
export function AppShell({campaigns,campaignId,onCampaignChange,children}:{campaigns:CampaignRef[];campaignId:string;onCampaignChange:(id:string)=>void;children:ReactNode}){
 return <div className="app"><aside><div className="brand"><Radio size={22}/> Voice AI <small>Platform</small></div>
 <nav aria-label="Основная навигация">{nav.map(([to,label,Icon])=><NavLink key={to} to={to}><Icon size={17}/><span>{label}</span></NavLink>)}</nav>
 <div className="aside-note">Демо · синтетические данные</div></aside>
 <div className="workspace"><header><label>Кампания<select aria-label="Активная кампания" value={campaignId} onChange={e=>onCampaignChange(e.target.value)}>
 {!campaignId&&<option value="">Не выбрана</option>}{campaigns.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><span className="badge warn">Без исходящих звонков</span></header>
 <main>{children}</main></div></div>;
}
