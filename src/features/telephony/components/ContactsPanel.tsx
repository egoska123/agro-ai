import {useState} from 'react';
import type {Contact,Consent} from '../../../shared/model/types';
import {csvRows,importPreview} from '../model/csv';
import type {ColumnMap} from '../model/csv';
import {eligible} from '../model/queue';
function consentLabel(x:Consent){return x==='granted'?'Согласие есть':x==='revoked'?'Отказ':'Нет подтверждения';}
export function ContactsPanel({contacts,allContacts,campaignId,onImport,onOptOut}:{contacts:Contact[];allContacts:Contact[];campaignId:string;onImport:(rows:string[][],columns:ColumnMap)=>void;onOptOut:(id:string)=>void}){
 const [csv,setCsv]=useState(''),[cols,setCols]=useState<ColumnMap>({name:0,phone:1,consent:2}),[error,setError]=useState('');
 let rows:string[][]=[],parseError='';try{rows=csvRows(csv);}catch(e){parseError=(e as Error).message;}
 const preview=importPreview(rows.slice(1),cols,allContacts,campaignId);
 function submit(){if(!campaignId||cols.name===cols.phone||cols.consent===cols.phone||cols.consent===cols.name){setError('Сопоставь разные столбцы и выбери кампанию.');return;}onImport(rows.slice(1),cols);setCsv('');setError('');}
 return <section className="panel"><div className="toolbar"><h2>Контакты</h2><label>Импорт CSV <input aria-label="Импорт CSV" type="file" accept=".csv,text/csv" onChange={async e=>{const f=e.currentTarget.files?.[0];if(!f)return;if(f.size>1_000_000){setError('Ограничение демо: 1 МБ');return;}setCsv(await f.text());setError('');}}/></label></div>
 {(error||parseError)&&<p role="alert">{error||parseError}</p>}
 {rows.length>1&&<div className="panel"><h3>Сопоставить колонки</h3><div className="grid fields">{([['name','Имя'],['phone','Телефон'],['consent','Согласие']] as const).map(([k,label])=><label key={k}>{label}<select value={cols[k]} onChange={e=>setCols({...cols,[k]:+e.target.value})}>{k==='consent'&&<option value={-1}>Нет колонки</option>}{rows[0].map((x,i)=><option key={i} value={i}>{x}</option>)}</select></label>)}</div><p>{preview.length} строк · {preview.filter(x=>x.phone&&!x.duplicate&&eligible(x)).length} доступны для симуляции</p><ul>{preview.slice(0,20).map(x=><li key={x.key}>{x.name} · {!x.phone?'Неверный номер':x.duplicate?'Дубликат':consentLabel(x.consent)}</li>)}</ul><button className="primary" onClick={submit}>Импортировать</button></div>}
 <div className="table-scroll"><table><thead><tr><th>Название</th><th>Телефон</th><th>Согласие</th><th></th></tr></thead><tbody>{contacts.map(c=><tr key={c.id}><td>{c.name}</td><td>{c.phone}</td><td>{consentLabel(c.consent)}</td><td>{!c.optOut&&<button onClick={()=>onOptOut(c.id)}>Исключить</button>}</td></tr>)}</tbody></table></div></section>;
}
