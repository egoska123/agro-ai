import { templateConfig, title } from '../model/campaign'
import { Input, Lines } from './Fields'
import type { StepProps } from './wizardTypes'

export function BasicsStep({c, agents, update}: StepProps) {
  return <>
        <div className="toolbar"><button type="button" disabled={c.template==='agro'} onClick={()=>update(templateConfig())}>Шаблон «Агрозакупки»</button>{c.template==='agro'&&<small>Шаблон применён. Все поля можно изменить.</small>}</div>
        <Lines row={c} onChange={update} fields={[[ 'name','Название кампании' ],['goal','Цель обзвона'],['description','Описание','area']]} />
        <Input label="AI-агент"><select value={c.agentId} onChange={e=>update({agentId:e.target.value})}><option value="">Выберите агента</option>{agents.filter(a=>a.status!=='archived'||a.id===c.agentId).map(a=><option disabled={a.status==='archived'} key={a.id} value={a.id}>{title(a)}{a.status==='archived'?' (архив)':''}</option>)}</select></Input>
        {!agents.some(a=>a.status!=='archived')&&<p>Сохраните черновик, затем создайте агента на вкладке «AI-агенты».</p>}
  </>
}
