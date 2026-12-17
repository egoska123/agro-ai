import {useState} from 'react';
import type {Dispatch,SetStateAction} from 'react';
import type {AppState} from '../shared/model/types';
import {PageHeading} from '../components/PageHeading';
import {CallbacksPanel} from '../features/telephony/components/CallbacksPanel';
import {ConnectionsPanel} from '../features/telephony/components/ConnectionsPanel';
import {ContactsPanel} from '../features/telephony/components/ContactsPanel';
import {QueuePanel} from '../features/telephony/components/QueuePanel';
import {audienceFor,cancelCallback,enqueue,mayCall,saveImported,scheduleCallback,simulateCall,withdrawConsent} from '../features/telephony/model/queue';
const tabs=['Очередь','Перезвоны','Контактные базы','Подключения'] as const;
export default function TelephonyPage({data,setData,campaignId}:{data:AppState;setData:Dispatch<SetStateAction<AppState>>;campaignId:string}){
 const [active,setActive]=useState<typeof tabs[number]>(tabs[0]);
 const contacts=audienceFor(data,campaignId),baseContacts=data.contacts.filter(c=>c.campaignId===campaignId);
 const queue=data.queue.filter(q=>q.campaignId===campaignId),callbacks=queue.filter(q=>q.kind==='Перезвон');
 const stats=[['В очереди',queue.filter(q=>q.status==='В очереди').length],['Активные звонки',0],['Перезвоны',callbacks.filter(q=>q.status==='В очереди').length],['Доступные линии',0]] as const;
 return <div><PageHeading kicker="ОПЕРАЦИИ" title="Телефония и очередь" description="Импорт базы, очередь и запланированные перезвоны." aside={<span className="badge warn">Симуляция · без звонков</span>}/>
 <div className="grid stats">{stats.map(([key,value])=><div className="panel" key={key}><small>{key}</small><strong>{value}</strong></div>)}</div>
 <div className="tabs">{tabs.map(x=><button key={x} aria-pressed={x===active} onClick={()=>setActive(x)}>{x}</button>)}</div>
 {active==='Очередь'&&<QueuePanel items={queue} contacts={contacts} allContacts={data.contacts} enabled={!!campaignId} onPrepare={()=>setData(d=>enqueue(d,campaignId))} onSimulate={id=>setData(d=>simulateCall(d,campaignId,id))}/>}
 {active==='Перезвоны'&&<CallbacksPanel items={callbacks} contacts={contacts} eligibleContacts={contacts.filter(c=>mayCall(c,data.contacts))} onSchedule={(id,when,reason)=>setData(d=>scheduleCallback(d,campaignId,id,when,reason))} onCancel={id=>setData(d=>cancelCallback(d,campaignId,id))}/>}
 {active==='Контактные базы'&&<ContactsPanel contacts={baseContacts} allContacts={data.contacts} campaignId={campaignId} onImport={(rows,cols)=>setData(d=>saveImported(d,campaignId,rows,cols))} onOptOut={id=>setData(d=>withdrawConsent(d,id))}/>}
 {active==='Подключения'&&<ConnectionsPanel items={data.connections} onCreate={(name,kind)=>setData(d=>({...d,connections:[...d.connections,{id:crypto.randomUUID(),name,kind,status:'Не подключено'}]}))}/>}
 </div>;
}
