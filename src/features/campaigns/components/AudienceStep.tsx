import { text, title } from '../model/campaign'
import { Input, Scroller } from './Fields'
import type { StepProps } from './wizardTypes'

export function AudienceStep({c, bases, allowedById, audience, search, setSearch, update, importAudience}: StepProps) {
    const selectContacts=(ids:string[])=>update({contactIds:[...new Set(ids)]})
    const allowed = [...allowedById.values()].filter(x=>[title(x),x.phone].some(v=>text(v).toLowerCase().includes(search.trim().toLowerCase())))
  return <>
        <div className="grid"><Input label="Контактная база"><select value={c.baseId||''} onChange={e=>update({baseId:e.target.value,contactIds:[]})}><option value="">Все контакты</option>{bases.map(b=><option key={b.id} value={b.id}>{title(b)}</option>)}</select></Input>
        <Input label="Импортировать контакты из CSV"><input type="file" accept=".csv,text/csv" onChange={e=>{const f=e.target.files?.[0];if(f)void importAudience(f);e.target.value=''}} /></Input>
        <Input label="Найти контакт"><input type="search" value={search} onChange={e=>setSearch(e.target.value)} /></Input></div>
        <p>Выбрано: <strong>{audience.length}</strong>. Учитываются только контакты с согласием. Повторяющиеся и заблокированные номера исключены.</p>
        <button type="button" disabled={!allowed.length} onClick={()=>selectContacts([...audience,...allowed.map(a=>a.id)])}>Выбрать найденные</button>{' '}
        <button type="button" disabled={!audience.length} onClick={()=>selectContacts([])}>Снять выбор</button>
        {allowed.length ? <Scroller><table><thead><tr><th scope="col">Выбор</th><th scope="col">Контакт</th><th scope="col">Номер</th></tr></thead><tbody>{allowed.map(x=><tr key={x.id}><td><input aria-label={'Выбрать '+title(x)} type="checkbox" checked={audience.includes(x.id)} onChange={e=>selectContacts(e.target.checked?[...audience,x.id]:audience.filter((k:string)=>k!==x.id))} /></td><td>{title(x)}</td><td>{x.phone}</td></tr>)}</tbody></table></Scroller>:<p>Нет доступных контактов. Загрузите CSV или добавьте базу в разделе телефонии.</p>}
  </>
}
