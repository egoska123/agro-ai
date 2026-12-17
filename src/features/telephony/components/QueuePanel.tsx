import type {Contact,QueueItem} from '../../../shared/model/types';
import {mayCall} from '../model/queue';
export function QueuePanel({items,contacts,allContacts,enabled,onPrepare,onSimulate}:{items:QueueItem[];contacts:Contact[];allContacts:Contact[];enabled:boolean;onPrepare:()=>void;onSimulate:(id:string)=>void}){
 return <section className="panel"><div className="toolbar"><h2>Очередь кампании</h2><button className="primary" onClick={onPrepare} disabled={!enabled}>Подготовить очередь</button></div>
 <p>В очередь попадают только контакты с отмеченным согласием, без отказа.</p>
 <div className="table-scroll"><table><thead><tr>{['Контакт','Тип','Статус','Попытки','Действие'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>
 {items.map(item=>{const c=contacts.find(c=>c.id===item.contactId);const scheduledInFuture=!!item.scheduledAt&&Date.parse(item.scheduledAt)>Date.now();
 return <tr key={item.id}><td>{c?.name??'—'}</td><td>{item.kind}</td><td>{item.status}</td><td>{item.attempts}</td><td><button onClick={()=>onSimulate(item.id)} disabled={item.status!=='В очереди'||scheduledInFuture||!c||!mayCall(c,allContacts)}>Симулировать звонок</button></td></tr>;})}
 </tbody></table></div>{items.length===0&&<p>Очередь пока пуста.</p>}</section>;
}
