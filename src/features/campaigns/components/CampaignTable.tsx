import { campaignState, id, statuses, title } from '../model/campaign'
import type { RecordRow } from '../model/campaign'
import { Avatar, Scroller } from './Fields'

interface TableProps {
  campaigns: RecordRow[]; agents: RecordRow[]; campaignId: string;
  open: (row?: RecordRow) => void; write: (row: RecordRow) => void;
  changeStatus: (row: RecordRow, status: string) => void; setStep: (step: number) => void;
}
export function CampaignTable({campaigns, agents, campaignId, open, write, changeStatus, setStep}: TableProps) { return <section className="panel" aria-label="Список кампаний"><div className="toolbar"><h2>Кампании</h2><button type="button" className="primary" onClick={()=>open()}>Новая кампания</button></div>
    {campaigns.length ? <Scroller><table><thead><tr>{['Кампания','Агент','Статус','Контакты','Прогресс','Активные','Перезвоны','Создана','Действия'].map(h=><th key={h} scope="col">{h}</th>)}</tr></thead><tbody>
    {campaigns.map(c=>{const assigned=agents.find(a=>a.id===c.agentId);const number=c.contactCount ?? c.contactIds?.length ?? 0;const processed=c.processed ?? c.processedCount ?? 0;return <tr key={c.id}>
      <td><button type="button" aria-current={campaignId===c.id?'true':undefined} onClick={()=>open(c)}>{title(c)}</button></td><td>{assigned ? <><Avatar avatar={assigned.avatar} /> {title(assigned)}</>:'Не назначен'}</td><td>{statuses[c.status] || c.status || 'Черновик'}</td><td>{number}</td><td>{processed} / {number}</td><td>{c.activeCalls??0}</td><td>{c.callbacks??c.callbackCount??0}</td><td>{Number.isFinite(Date.parse(c.createdAt))?new Date(c.createdAt).toLocaleDateString('ru-RU'):'—'}</td>
      <td><div className="toolbar"><button type="button" aria-label={'Редактировать '+title(c)} onClick={()=>open(c)}>Изменить</button><button type="button" aria-label={'Дублировать '+title(c)} onClick={()=>{const copy={...campaignState(c),id:id(),name:title(c)+' (копия)',status:'draft',createdAt:new Date().toISOString(),wizardStep:0,processed:0,processedCount:0,activeCalls:0,callbacks:0,callbackCount:0};write(copy);open(copy)}}>Дублировать</button>
      {['draft','stopped','completed','Черновик'].includes(c.status) && <button type="button" onClick={()=>{open(c);setStep(6)}}>К запуску</button>}
      {['active','waiting','scheduled'].includes(c.status) && <button type="button" onClick={()=>changeStatus(c,'paused')}>Пауза</button>}
      {c.status==='paused' && <button type="button" onClick={()=>changeStatus(c,'active')}>Возобновить</button>}
      {['active','paused','scheduled','waiting'].includes(c.status) && <button type="button" onClick={()=>changeStatus(c,'stopped')}>Остановить</button>}</div></td>
    </tr>})}
    </tbody></table></Scroller>:<p>Кампаний пока нет. Создайте первую с нуля или по шаблону «Агрозакупки».</p>}</section>
}
