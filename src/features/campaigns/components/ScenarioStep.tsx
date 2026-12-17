import { arr, blankStage, id, text, title } from '../model/campaign'
import type { RecordRow } from '../model/campaign'
import { Input, Lines, ListEditor } from './Fields'
import type { StepProps } from './wizardTypes'

export function ScenarioStep({c, knowledge, kbSearch, setKbSearch, update, setData, loadKnowledge}: StepProps) {
  const selectedKnowledge=knowledge.filter(k=>c.knowledgeIds?.includes(k.id))
  return <>
        <Lines row={c} onChange={update} fields={[[ 'conversationGoal','Цель разговора' ],['instructions','Инструкции для AI','area'],['objections','Обработка возражений','area']]} />
        <ListEditor rows={c.stages} onChange={stages=>update({stages})} label="Этап разговора" add={blankStage} order>{(s,modify)=><>
          <Lines row={s} onChange={modify} fields={[[ 'name','Название этапа' ],['goal','Цель этапа'],['instructions','Инструкции','area'],['phrases','Примеры реплик','area'],['questions','Вопросы','area'],['collect','Ключи собираемых полей'],['end','Условия завершения']]} />
          <ListEditor rows={arr(s.branches)} onChange={branches=>modify({branches})} label="Ветка" add={()=>({id:id(),condition:'',targetId:'end'})}>{(b,editBranch)=><div className="grid"><Input label="Когда перейти"><input value={b.condition} onChange={e=>editBranch({condition:e.target.value})} /></Input><Input label="Следующий этап"><select value={b.targetId} onChange={e=>editBranch({targetId:e.target.value})}><option value="end">Завершить разговор</option>{c.stages.filter((x:RecordRow)=>x.id!==s.id).map((x:RecordRow)=><option value={x.id} key={x.id}>{title(x)}</option>)}</select></Input></div>}</ListEditor>
        </>}</ListEditor>
        <h4>База знаний</h4>
        <div className="grid"><Input label="Загрузить справочник"><input type="file" accept=".csv,.json,.md,.markdown" onChange={e=>{const f=e.target.files?.[0];if(f)void loadKnowledge(f);e.target.value=''}} /></Input>
        <Input label="Поиск по справочникам"><input value={kbSearch} onChange={e=>setKbSearch(e.target.value)} /></Input></div>
        {knowledge.filter(k=>(title(k)+' '+text(k.content)).toLowerCase().includes(kbSearch.toLowerCase())).map(k=><details key={k.id}><summary>{title(k)} {selectedKnowledge.some(r=>r.id===k.id)?'· подключён':''}</summary>
          <Input label="Подключить к кампании"><input type="checkbox" checked={selectedKnowledge.some(r=>r.id===k.id)} onChange={e=>update({knowledgeIds:e.target.checked?[...selectedKnowledge.map(x=>x.id),k.id]:selectedKnowledge.filter(x=>x.id!==k.id).map(x=>x.id)})} /></Input>
          <Input label="Содержимое справочника"><textarea value={k.content||''} onChange={e=>{const content=e.target.value;setData((old:RecordRow)=>({...old,knowledge:arr(old.knowledge).map(r=>r.id===k.id?{...r,content}:r)}))}} /></Input>
          <button type="button" onClick={()=>{update({knowledgeIds:selectedKnowledge.filter(x=>x.id!==k.id).map(x=>x.id)});setData((old:RecordRow)=>({...old,knowledge:arr(old.knowledge).filter(r=>r.id!==k.id),campaigns:arr(old.campaigns).map(x=>({...x,knowledgeIds:(Array.isArray(x.knowledgeIds)?x.knowledgeIds:[]).filter((v:string)=>v!==k.id)}))}))}}>Удалить справочник из всех кампаний</button>
        </details>)}
  </>
}
