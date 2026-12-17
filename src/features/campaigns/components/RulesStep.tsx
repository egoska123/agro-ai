import { arr, directions, id, ops, title } from '../model/campaign'
import type { RecordRow } from '../model/campaign'
import { Input, Lines, ListEditor } from './Fields'
import type { StepProps } from './wizardTypes'

export function RulesStep({c, update}: StepProps) {
  return <>
        <h4>Этапы бизнес-воронки</h4><ListEditor rows={c.funnel} onChange={funnel=>update({funnel})} label="Этап воронки" add={()=>({id:id(),name:'',description:'',color:'#16a34a',condition:'',action:''})} order>{(f,mod)=><Lines row={f} onChange={mod} fields={[[ 'name','Название этапа' ],['description','Описание'],['condition','Условие попадания'],['color','Цвет','color'],['action','Дальнейшее действие']]} />}</ListEditor>
        <h4>Автоматические правила «ЕСЛИ → ТО»</h4><p>Правила проверяются по порядку. Запрет обзвона важнее любых повторных попыток.</p>
        <ListEditor rows={c.rules} onChange={rules=>update({rules})} label="Правило" add={()=>({id:id(),name:'',mode:'AND',conditions:[{id:id(),source:'field',field:'',op:'равно',value:''}],action:'',stageId:''})} order>{(r,mod)=><>
          <Lines row={r} onChange={mod} fields={[[ 'name','Название правила' ]]} />
          <Input label="Сочетание условий"><select value={r.mode||'AND'} onChange={e=>mod({mode:e.target.value})}><option value="AND">Все условия (AND)</option><option value="OR">Любое условие (OR)</option></select></Input>
          <ListEditor rows={arr(r.conditions)} onChange={conditions=>mod({conditions})} label="Условие" add={()=>({id:id(),source:'field',field:'',op:'равно',value:''})}>{(rule,modify)=><>
            <div className="grid"><Input label="Источник условия"><select value={rule.source||'field'} onChange={e=>modify({source:e.target.value})}>{[['field','Поле результата'],['intent','Намерение'],['technical','Технический итог'],['refusal','Статус отказа'],['any','Любая запись 1:N'],['all','Все записи 1:N']].map(([value,label])=><option value={value} key={value}>{label}</option>)}</select></Input>
            <Input label="Проверка"><select value={rule.op} onChange={e=>modify({op:e.target.value})}>{ops.map(x=><option key={x}>{x}</option>)}</select></Input></div>
            <Lines row={rule} onChange={modify} fields={['заполнено','не заполнено'].includes(rule.op)?[['field','Поле или сигнал']]:[['field','Поле или сигнал'],['value','Значение']]} />
          </>}</ListEditor>
          <Input label="Действие"><select value={r.action} onChange={e=>mod({action:e.target.value})}><option value="">Выберите действие</option>{directions.map(d=><option key={d}>{d}</option>)}</select></Input>
          {r.action==='Назначить этап'&&<Input label="Бизнес-этап"><select value={r.stageId||''} onChange={e=>mod({stageId:e.target.value})}><option value="">Выберите этап</option>{c.funnel.map((f:RecordRow)=><option key={f.id} value={f.id}>{title(f)}</option>)}</select></Input>}
        </>}</ListEditor>
        <Input label="Если ни одно правило не подошло"><select value={c.fallbackAction||'Проверка менеджером'} onChange={e=>update({fallbackAction:e.target.value})}>{directions.filter(x=>x!=='Назначить этап').map(x=><option key={x}>{x}</option>)}</select></Input>
  </>
}
