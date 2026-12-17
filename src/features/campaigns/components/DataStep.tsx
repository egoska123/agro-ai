import { arr, id, sampleValue } from '../model/campaign'
import type { RecordRow } from '../model/campaign'
import { Fields, Lines, ListEditor, Scroller } from './Fields'
import type { StepProps } from './wizardTypes'

export function DataStep({c, update}: StepProps) {
    const preview=Object.fromEntries([...c.fields.map((f:RecordRow)=>[f.key||f.name||'field',sampleValue(f)]),...c.groups.map((g:RecordRow)=>[g.key||g.name||'items',[{item_id:'example-1',...Object.fromEntries(arr(g.fields).map(f=>[f.key||f.name||'field',sampleValue(f)]))}]])])
  return <>
        <h4>Одиночные поля (1:1)</h4><Fields rows={c.fields} onChange={fields=>update({fields})} />
        <h4>Повторяемые таблицы (1:N)</h4><ListEditor rows={c.groups} onChange={groups=>update({groups})} label="Таблица" add={()=>({id:id(),name:'',key:'',fields:[]})}>{(g,modify)=><><Lines row={g} onChange={modify} fields={[[ 'name','Название таблицы' ],['key','Ключ таблицы']]} /><Fields rows={arr(g.fields)} onChange={fields=>modify({fields})} /></>}</ListEditor>
        <details><summary>Предпросмотр примера результатов</summary><Scroller><table><thead><tr>{[...c.fields,...c.groups].map((x:RecordRow,i:number)=><th key={x.id||i} scope="col">{x.name||x.key||'Новое поле'}</th>)}</tr></thead><tbody><tr>{[...c.fields,...c.groups].map((x:RecordRow,i:number)=><td key={x.id||i}>{JSON.stringify(preview[x.key||x.name||'field'])}</td>)}</tr></tbody></table></Scroller><pre>{JSON.stringify({result:preview,fields:c.fields,groups:c.groups},null,2)}</pre></details>
  </>
}
