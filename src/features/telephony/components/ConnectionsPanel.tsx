import {useState} from 'react';
import type {Connection} from '../../../shared/model/types';
export function ConnectionsPanel({items,onCreate}:{items:Connection[];onCreate:(name:string,kind:Connection['kind'])=>void}){
 const [name,setName]=useState(''),[kind,setKind]=useState<Connection['kind']>('SIP');
 return <section className="panel"><h2>Профили телефонии</h2><p>Реальный провайдер не подключён. Не вводи пароли или ключи в демо.</p>
 <form className="toolbar" onSubmit={e=>{e.preventDefault();if(!name.trim())return;onCreate(name.trim(),kind);setName('');}}><label>Название <input required value={name} onChange={e=>setName(e.target.value)}/></label><label>Тип <select value={kind} onChange={e=>setKind(e.target.value==='API'?'API':'SIP')}><option>SIP</option><option>API</option></select></label><button type="submit">Добавить профиль</button></form>
 {items.map(x=><p key={x.id}>{x.name} · {x.kind} · {x.status}</p>)}</section>;
}
