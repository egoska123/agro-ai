import { names } from '../model/campaign'
import type { WizardProps } from './wizardTypes'
import { BasicsStep } from './BasicsStep'
import { AudienceStep } from './AudienceStep'
import { ScenarioStep } from './ScenarioStep'
import { DataStep } from './DataStep'
import { RulesStep } from './RulesStep'
import { ToolsStep } from './ToolsStep'
import { LaunchStep } from './LaunchStep'

const steps = [BasicsStep, AudienceStep, ScenarioStep, DataStep, RulesStep, ToolsStep, LaunchStep] as const

export function Wizard({step, advance, start, save, issue, setEditing, ...props}: WizardProps) {
  const { c, setIssue, setStep } = props
  const Step = steps[step]
    return <section className="panel" aria-label="Конструктор кампании">
      <div className="toolbar"><div><p>КОНСТРУКТОР · ШАГ {step+1} ИЗ {names.length}</p><h2>{c.name || 'Новая кампания'}</h2></div><button type="button" onClick={()=>{setEditing(null);setIssue('')}}>К списку</button></div>
      <nav className="tabs" aria-label="Шаги конструктора">{names.map((name,i)=><button type="button" key={name} aria-current={i===step?'step':undefined} aria-pressed={i===step} disabled={i>step} onClick={()=>{setStep(i);setIssue('')}}>{i+1}. {name}</button>)}</nav>
      <h3>{names[step]}</h3>
      <Step {...props} />
      {issue&&<p role="alert">{issue}</p>}
      <div className="toolbar" style={{marginTop:'1rem'}}><button type="button" disabled={!step} onClick={()=>{setStep(step-1);setIssue('')}}>Назад</button>
        <button type="button" onClick={save}>{c.status==='draft'?'Сохранить черновик':'Сохранить изменения'}</button>
        {step<6?<button type="button" className="primary" onClick={advance}>Продолжить</button>:<button type="button" className="primary" onClick={start}>{c.launch.mode==='scheduled'?'Запланировать демо':'Запустить демо-кампанию'}</button>}</div>
    </section>
  }
