import {useState} from 'react';
import {csvRows, importPreview, eligible, mayCall, campaignAudience, demoCall} from './demo.mjs';
type Props={data:any,setData:any,campaignId:string,setCampaignId:(id:string)=>void};
const tabs=['Очередь','Перезвоны','Контактные базы','Подключения'];
function consentLabel(x:string){return x==='granted'?'Согласие есть':x==='revoked'?'Отказ':'Нет подтверждения';}
export default function Telephony({data,setData,campaignId}:Props){
 const [active,tab]=useState(tabs[0]),[csv,setCsv]=useState(''),[cols,setCols]=useState({name:0,phone:1,consent:2}),[error,setError]=useState(''),[profile,setProfile]=useState(''),[kind,setKind]=useState('SIP');
 const [callbackContact,setCallbackContact]=useState(''),[callbackWhen,setCallbackWhen]=useState(''),[callbackReason,setCallbackReason]=useState('');
 const selected=data.campaigns.find((c:any)=>c.id===campaignId);
 const baseContacts=data.contacts.filter((c:any)=>c.campaignId===campaignId);
 const contacts=campaignAudience(data.contacts,selected);
 const queue=data.queue.filter((c:any)=>c.campaignId===campaignId);
 let rows:any[]=[], parseError='';try{rows=csvRows(csv);}catch(e){parseError=(e as Error).message;}
 type Preview={key:number,phone:string|null,name:string,duplicate:boolean,consent:string,optOut:boolean};
 const preview:Preview[]=importPreview(rows.slice(1),cols,data.contacts,campaignId);
 function enqueue(){setData((d:any)=>{
  const prior=new Set(d.queue.filter((q:any)=>q.campaignId===campaignId&&q.kind==='Первичный').map((q:any)=>q.contactId));
  const next=(campaignAudience(d.contacts,d.campaigns.find((c:any)=>c.id===campaignId)) as any[]).filter((c:any)=>mayCall(c,d.contacts)&&!prior.has(c.id)).map((c:any)=>({id:crypto.randomUUID(),campaignId,contactId:c.id,kind:'Первичный',status:'В очереди',attempts:0,scheduledAt:null}));
  return {...d,queue:[...d.queue,...next]};
 });}
 function run(id:string){setData((d:any)=>{
  const item=d.queue.find((q:any)=>q.id===id&&q.campaignId===campaignId&&q.status==='В очереди');
  if(item?.scheduledAt&&Date.parse(item.scheduledAt)>Date.now())return d;
  const contact=item&&d.contacts.find((c:any)=>c.id===item.contactId);if(!contact||!mayCall(contact,d.contacts))return d;
  return {...d,queue:d.queue.map((q:any)=>q.id===id?{...q,status:'Симуляция завершена',attempts:q.attempts+1}:q),calls:[demoCall(contact,campaignId),...d.calls]};
 });}
 function saveImport(){
  if(!campaignId||cols.name===cols.phone||cols.consent===cols.phone||cols.consent===cols.name){setError('Сопоставь разные столбцы и выбери кампанию.');return;}
  setData((d:any)=>({...d,contacts:[...d.contacts,...(importPreview(rows.slice(1),cols,d.contacts,campaignId) as Preview[]).filter(x=>x.phone&&!x.duplicate).map(x=>({...x,campaignId,id:crypto.randomUUID()}))]}));setCsv('');setError('');
 }
 return <div><div className="page-title"><div><p className="eyebrow">ОПЕРАЦИИ</p><h1>Телефония и очередь</h1><p>Импорт базы, очередь и запланированные перезвоны.</p></div><span className="badge warn">Симуляция · без звонков</span></div>
 <div className="grid stats">{[['В очереди',queue.filter((x:any)=>x.status==='В очереди').length],['Активные звонки',0],['Перезвоны',queue.filter((x:any)=>x.kind==='Перезвон'&&x.status==='В очереди').length],['Доступные линии',0]].map(([k,v])=><div className="panel" key={k}><small>{k}</small><strong>{v}</strong></div>)}</div>
 <div className="tabs">{tabs.map(x=><button key={x} aria-pressed={x===active} onClick={()=>tab(x)}>{x}</button>)}</div>
 {active==='Очередь'&&<section className="panel"><div className="toolbar"><h2>Очередь кампании</h2><button className="primary" onClick={enqueue} disabled={!campaignId}>Подготовить очередь</button></div><p>В очередь попадают только контакты с отмеченным согласием, без отказа.</p><div className="table-scroll"><table><thead><tr>{['Контакт','Тип','Статус','Попытки','Действие'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{queue.map((q:any)=><tr key={q.id}><td>{contacts.find((c:any)=>c.id===q.contactId)?.name??'—'}</td><td>{q.kind}</td><td>{q.status}</td><td>{q.attempts}</td><td><button onClick={()=>run(q.id)} disabled={q.status!=='В очереди'||(q.scheduledAt&&Date.parse(q.scheduledAt)>Date.now())||!contacts.some((c:any)=>c.id===q.contactId&&mayCall(c,data.contacts))}>Симулировать звонок</button></td></tr>)}</tbody></table></div>{!queue.length&&<p>Очередь пока пуста.</p>}</section>}
 {active==='Перезвоны'&&<section className="panel"><h2>Согласованные перезвоны</h2><p>Запись остаётся в исходной кампании. Дата интерпретируется по часовому поясу браузера. Автодозвон в демо отключён.</p>
 <form className="toolbar" onSubmit={e=>{e.preventDefault();const when=Date.parse(callbackWhen);if(!Number.isFinite(when)||when<=Date.now()){setError('Выбери время в будущем.');return;}
 setData((d:any)=>{if(!(campaignAudience(d.contacts,d.campaigns.find((c:any)=>c.id===campaignId)) as any[]).some((c:any)=>c.id===callbackContact&&mayCall(c,d.contacts)))return d;const scheduledAt=new Date(when).toISOString();
 if(d.queue.some((q:any)=>q.campaignId===campaignId&&q.contactId===callbackContact&&q.kind==='Перезвон'&&q.scheduledAt===scheduledAt&&q.status==='В очереди'))return d;
 return {...d,queue:[...d.queue,{id:crypto.randomUUID(),campaignId,contactId:callbackContact,kind:'Перезвон',status:'В очереди',attempts:0,scheduledAt,reason:callbackReason.trim()}]};});setCallbackWhen('');setCallbackReason('');setError('');}}>
 <label>Контакт <select required value={callbackContact} onChange={e=>setCallbackContact(e.target.value)}><option value="">Выбрать</option>{contacts.filter((c:any)=>mayCall(c,data.contacts)).map((c:any)=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
 <label>Дата и время <input required type="datetime-local" value={callbackWhen} onChange={e=>setCallbackWhen(e.target.value)}/></label>
 <label>Контекст <input required value={callbackReason} onChange={e=>setCallbackReason(e.target.value)}/></label><button className="primary" type="submit">Запланировать</button></form>
 {error&&<p role="alert">{error}</p>}
 {queue.filter((x:any)=>x.kind==='Перезвон').map((q:any)=><div className="toolbar" key={q.id}><span>{contacts.find((c:any)=>c.id===q.contactId)?.name??'—'} · {new Date(q.scheduledAt).toLocaleString('ru-RU')} · {q.reason}</span><button disabled={q.status!=='В очереди'} onClick={()=>setData((d:any)=>({...d,queue:d.queue.map((x:any)=>x.id===q.id?{...x,status:'Отменён'}:x)}))}>Отменить</button></div>)}
 {!queue.some((x:any)=>x.kind==='Перезвон')&&<p>Нет запланированных перезвонов.</p>}</section>}
 {active==='Контактные базы'&&<section className="panel"><div className="toolbar"><h2>Контакты</h2><label>Импорт CSV <input aria-label="Импорт CSV" type="file" accept=".csv,text/csv" onChange={async e=>{const f=e.currentTarget.files?.[0];if(!f)return;if(f.size>1_000_000){setError('Ограничение демо: 1 МБ');return;}setCsv(await f.text());setError('');}}/></label></div>
 {(error||parseError)&&<p role="alert">{error||parseError}</p>}
 {rows.length>1&&<div className="panel"><h3>Сопоставить колонки</h3><div className="grid fields">{([['name','Имя'],['phone','Телефон'],['consent','Согласие']] as const).map(([k,label])=><label key={k}>{label}<select value={cols[k]} onChange={e=>setCols({...cols,[k]:+e.target.value})}>{k==='consent'&&<option value={-1}>Нет колонки</option>}{rows[0].map((x:string,i:number)=><option key={i} value={i}>{x}</option>)}</select></label>)}</div><p>{preview.length} строк · {preview.filter(x=>x.phone&&!x.duplicate&&eligible(x)).length} доступны для симуляции</p><ul>{preview.slice(0,20).map(x=><li key={x.key}>{x.name} · {!x.phone?'Неверный номер':x.duplicate?'Дубликат':consentLabel(x.consent)}</li>)}</ul><button className="primary" onClick={saveImport}>Импортировать</button></div>}
 <div className="table-scroll"><table><thead><tr><th>Название</th><th>Телефон</th><th>Согласие</th><th></th></tr></thead><tbody>{baseContacts.map((c:any)=><tr key={c.id}><td>{c.name}</td><td>{c.phone}</td><td>{consentLabel(c.consent)}</td><td>{!c.optOut&&<button onClick={()=>setData((d:any)=>({...d,contacts:d.contacts.map((x:any)=>x.id===c.id?{...x,optOut:true,consent:'revoked'}:x)}))}>Исключить</button>}</td></tr>)}</tbody></table></div></section>}
 {active==='Подключения'&&<section className="panel"><h2>Профили телефонии</h2><p>Реальный провайдер не подключён. Не вводи пароли или ключи в демо.</p><form className="toolbar" onSubmit={e=>{e.preventDefault();if(!profile.trim())return;setData((d:any)=>({...d,connections:[...d.connections,{id:crypto.randomUUID(),name:profile.trim(),kind,status:'Не подключено'}]}));setProfile('');}}><label>Название <input required value={profile} onChange={e=>setProfile(e.target.value)}/></label><label>Тип <select value={kind} onChange={e=>setKind(e.target.value)}><option>SIP</option><option>API</option></select></label><button type="submit">Добавить профиль</button></form>{data.connections.map((x:any)=><p key={x.id}>{x.name} · {x.kind} · {x.status}</p>)}</section>}
 </div>;
}
