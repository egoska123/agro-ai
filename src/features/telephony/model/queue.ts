import type {AppState,CallRecord,CampaignRef,Contact,QueueItem} from '../../../shared/model/types';
import {importPreview} from './csv.ts';
import type {ColumnMap} from './csv.ts';
export function eligible(row:Pick<Contact,"consent"|"optOut">){return row.consent==='granted'&&!row.optOut;}
export function mayCall(row:Contact,contacts:Contact[]){return eligible(row)&&!contacts.some(c=>c.phone===row.phone&&(c.optOut||c.consent==='revoked'));}
export function campaignAudience(contacts:Contact[],campaign?:CampaignRef){const ids=Array.isArray(campaign?.contactIds)?new Set(campaign.contactIds):null;return contacts.filter(c=>ids?ids.has(c.id):c.campaignId===campaign?.id);}
export function demoCall(contact:Contact,campaignId:string):CallRecord {
 const text='Не сорок, а четырнадцать тонн карбамида к 10 февраля.';
 const transcript=[{at:'00:08',role:'Агент',text:'Какой объём и к какому сроку вам нужен?'},{at:'00:12',role:'Собеседник',text}];
 return {id:crypto.randomUUID(),campaignId,contactId:contact.id,contactName:contact.name,contact:contact.name,phone:contact.phone,startedAt:new Date().toISOString(),duration:18,status:'completed',result:'Потребность подтверждена',stage:'Нужна проверка',transcript,evidence:[{at:'00:12',text}],extracted:{product:'Карбамид',volume:14,unit:'т',delivery:'К 10 февраля'},items:[{item_id:crypto.randomUUID(),product:'Карбамид',volume:14,unit:'т',delivery:'К 10 февраля'}],apiLogs:[],simulated:true};
}
export function audienceFor(state:AppState,id:string){return campaignAudience(state.contacts,state.campaigns.find(c=>c.id===id));}
export function enqueue(state:AppState,campaignId:string):AppState {
 const prior=new Set(state.queue.filter(q=>q.campaignId===campaignId&&q.kind==='Первичный').map(q=>q.contactId));
 const next:QueueItem[]=audienceFor(state,campaignId).filter(c=>mayCall(c,state.contacts)&&!prior.has(c.id)).map(c=>({id:crypto.randomUUID(),campaignId,contactId:c.id,kind:'Первичный',status:'В очереди',attempts:0,scheduledAt:null}));
 return {...state,queue:[...state.queue,...next]};
}
export function simulateCall(state:AppState,campaignId:string,id:string,now=Date.now()):AppState {
 const item=state.queue.find(q=>q.id===id&&q.campaignId===campaignId&&q.status==='В очереди');
 if(!item || (item.scheduledAt&&Date.parse(item.scheduledAt)>now))return state;
 const contact=state.contacts.find(c=>c.id===item.contactId);if(!contact||!mayCall(contact,state.contacts))return state;
 return {...state,queue:state.queue.map(q=>q.id===id?{...q,status:'Симуляция завершена',attempts:q.attempts+1}:q),calls:[demoCall(contact,campaignId),...state.calls]};
}
export function saveImported(state:AppState,campaignId:string,rows:string[][],columns:ColumnMap):AppState {
 const contacts=importPreview(rows,columns,state.contacts,campaignId).flatMap(({phone,duplicate,name,consent,optOut})=>phone&&!duplicate?[{id:crypto.randomUUID(),campaignId,phone,name,consent,optOut}]:[]);
 return {...state,contacts:[...state.contacts,...contacts]};
}
export function withdrawConsent(state:AppState,id:string):AppState{return {...state,contacts:state.contacts.map(x=>x.id===id?{...x,optOut:true,consent:'revoked'}:x)};}
export function scheduleCallback(state:AppState,campaignId:string,contactId:string,when:number,reason:string,now=Date.now()):AppState {
 if(!Number.isFinite(when)||when<=now||!reason.trim()||!audienceFor(state,campaignId).some(c=>c.id===contactId&&mayCall(c,state.contacts)))return state;
 const scheduledAt=new Date(when).toISOString();
 if(state.queue.some(q=>q.campaignId===campaignId&&q.contactId===contactId&&q.kind==='Перезвон'&&q.scheduledAt===scheduledAt&&q.status==='В очереди'))return state;
 return {...state,queue:[...state.queue,{id:crypto.randomUUID(),campaignId,contactId,kind:'Перезвон',status:'В очереди',attempts:0,scheduledAt,reason:reason.trim()}]};
}
export function cancelCallback(state:AppState,campaignId:string,id:string):AppState{return {...state,queue:state.queue.map(q=>q.campaignId===campaignId&&q.id===id&&q.kind==='Перезвон'&&q.status==='В очереди'?{...q,status:'Отменён'}:q)};}
