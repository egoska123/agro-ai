export type Consent = 'granted' | 'unknown' | 'revoked';
export interface Contact {id:string;campaignId:string;name:string;phone:string;consent:Consent;status?:string;optOut?:boolean}
export interface CampaignRef {id:string;name:string;contactIds?:string[];status?:string;[key:string]:unknown}
export interface AgentRef {id:string;name:string;[key:string]:unknown}
export interface QueueItem {id:string;campaignId:string;contactId:string;kind:'Первичный'|'Перезвон';status:'В очереди'|'Симуляция завершена'|'Отменён';attempts:number;scheduledAt:string|null;reason?:string}
export interface Connection {id:string;name:string;kind:'SIP'|'API';status:'Не подключено'}
export interface CallRecord {id:string;campaignId:string;contactId:string;[key:string]:unknown}
export interface AppState {campaigns:CampaignRef[];agents:AgentRef[];contacts:Contact[];queue:QueueItem[];connections:Connection[];calls:CallRecord[];[key:string]:unknown}
