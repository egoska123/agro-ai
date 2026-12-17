import {useState} from 'react';
import type {Contact,QueueItem} from '../../../shared/model/types';
export function CallbacksPanel({items,contacts,eligibleContacts,onSchedule,onCancel}:{items:QueueItem[];contacts:Contact[];eligibleContacts:Contact[];onSchedule:(contactId:string,when:number,reason:string)=>void;onCancel:(id:string)=>void}){
 const [id,setId]=useState(''),[date,setDate]=useState(''),[reason,setReason]=useState(''),[error,setError]=useState('');
 return <section className="panel"><h2>Согласованные перезвоны</h2><p>Дата интерпретируется по часовому поясу браузера. Автодозвон в демо отключён.</p>
 <form className="toolbar" onSubmit={e=>{e.preventDefault();const when=Date.parse(date);if(!Number.isFinite(when)||when<=Date.now()){setError('Выбери время в будущем.');return;}onSchedule(id,when,reason);setDate('');setReason('');setError('');}}>
 <label>Контакт <select required value={id} onChange={e=>setId(e.target.value)}><option value="">Выбрать</option>{eligibleContacts.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
 <label>Дата и время <input required type="datetime-local" value={date} onChange={e=>setDate(e.target.value)}/></label>
 <label>Контекст <input required value={reason} onChange={e=>setReason(e.target.value)}/></label><button className="primary" type="submit">Запланировать</button></form>
 {error&&<p role="alert">{error}</p>}
 {items.map(q=><div className="toolbar" key={q.id}><span>{contacts.find(c=>c.id===q.contactId)?.name??'—'} · {q.scheduledAt?new Date(q.scheduledAt).toLocaleString('ru-RU'):'—'} · {q.reason}</span><button disabled={q.status!=='В очереди'} onClick={()=>onCancel(q.id)}>Отменить</button></div>)}
 {!items.length&&<p>Нет запланированных перезвонов.</p>}</section>;
}
