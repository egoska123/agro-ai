import { names, title } from '../model/campaign'
import type { RecordRow } from '../model/campaign'
import { Input, Lines } from './Fields'
import type { StepProps } from './wizardTypes'

export function LaunchStep({c, profiles, agents, audience, update, validate, setIssue, simulation, setSimulation, setStep}: StepProps) {
    const patchLaunch=(p:RecordRow)=>update({launch:{...c.launch,...p}})
  return <>
        <p>Демо-режим. Нет подключения к реальной телефонии; действия не совершают звонков.</p>
        <div className="grid"><Input label="Профиль телефонии"><select value={c.launch.profileId} onChange={e=>patchLaunch({profileId:e.target.value,number:''})}><option value="">Симулятор без профиля</option>{profiles.map(p=><option key={p.id} value={p.id}>{title(p)}</option>)}</select></Input>
        <Input label="Исходящий номер"><select value={c.launch.number} onChange={e=>patchLaunch({number:e.target.value})}><option value="">Демо-номер</option>{(profiles.find(p=>p.id===c.launch.profileId)?.numbers || []).map((p:any)=>{const number=typeof p==='string'?p:p.number||p.phone;return number?<option key={number}>{number}</option>:null})}</select></Input>
        <Input label="Часовой пояс"><select value={c.launch.timezone} onChange={e=>patchLaunch({timezone:e.target.value})}>{[...new Set(['Europe/Moscow','Europe/Amsterdam','Asia/Yekaterinburg','Asia/Novosibirsk','Asia/Vladivostok','UTC',c.launch.timezone].filter(Boolean))].map(z=><option key={z}>{z}</option>)}</select></Input>
        <Input label="Режим запуска"><select value={c.launch.mode} onChange={e=>patchLaunch({mode:e.target.value})}><option value="manual">Вручную</option><option value="scheduled">По расписанию</option></select></Input></div>
        <Lines row={c.launch} onChange={patchLaunch} fields={[[ 'from','Рабочее окно с','time' ],['to','Рабочее окно до','time'],['limit','Лимит обзвона','number'],['attempts','Количество попыток','number'],['interval','Интервал между попытками, мин','number'],...(c.launch.mode==='scheduled'?[['startsAt','Дата запуска (локальное время браузера)','datetime-local']]:[])]} />
        <details><summary>Предпросмотр конфигурации</summary><p>{title(c)} · {agents.find(x=>x.id===c.agentId)?.name || 'Без агента'} · контакты: {audience.length} · этапы: {c.stages.length}</p><pre>{JSON.stringify({goal:c.goal,launch:c.launch,fields:c.fields,groups:c.groups,restTools:c.tools.map((x:RecordRow)=>x.name)},null,2)}</pre></details>
        <button type="button" onClick={()=>{for(let i=0;i<names.length;i++){const error=validate(i);if(error){setStep(i);setIssue(error);return}}setIssue('');setSimulation(true)}}>Проверить и симулировать</button>
        {simulation&&<p role="status">Конфигурация прошла проверку. Симуляция использует вымышленного собеседника и не набирает телефон.</p>}
  </>
}
