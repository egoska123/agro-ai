import { useState } from 'react'
import { arr, blankAgent, campaignState, fresh, id, names, sharedShape, text, validateCampaignStep } from '../features/campaigns/model/campaign'
import type { Props, RecordRow } from '../features/campaigns/model/campaign'
import { contactAllowed, normalizePhone, parseCsv, resolveAudience } from '../features/campaigns/model/audience'
import { CampaignTable } from '../features/campaigns/components/CampaignTable'
import { AgentCatalog, AgentEditor } from '../features/campaigns/components/Agents'
import { Wizard } from '../features/campaigns/components/Wizard'

export default function CampaignsPage({data,setData,campaignId,setCampaignId}:Props) {
  const [tab,setTab] = useState<'campaigns'|'agents'>('campaigns')
  const [editing,setEditing] = useState<RecordRow|null>(null)
  const [agent,setAgent] = useState<RecordRow|null>(null)
  const [step,setStep] = useState(0)
  const [issue,setIssue] = useState('')
  const [notice,setNotice] = useState('')
  const [search,setSearch] = useState('')
  const [kbSearch,setKbSearch] = useState('')
  const [simulation,setSimulation] = useState(false)
  const [agentTest,setAgentTest] = useState(false)
  const [restPreview,setRestPreview] = useState<string|null>(null)
  const { bases, allContacts, allowedById, audience, blockedPhones } = resolveAudience(data, editing)
  const agents = arr(data.agents)
  const profiles = arr(data.telephonyProfiles || data.profiles || data.connections)
  const knowledge = arr(data.knowledge)
  const campaigns = arr(data.campaigns)
  function write(row: RecordRow) {
    const item = sharedShape(row)
    setData((old: RecordRow) => {
      const current = arr(old.campaigns)
      return {...old,campaigns:current.some(x=>x.id===item.id) ? current.map(x=>x.id===item.id?item:x) : [...current,item]}
    })
  }
  function open(row?: RecordRow) {
    setIssue('');setNotice('');setSearch('');setKbSearch('');setSimulation(false);setRestPreview(null)
    const next = row ? campaignState(row) : fresh()
    if(row && !Array.isArray(row.contactIds)) next.contactIds=allContacts.filter(x=>x.campaignId===row.id && contactAllowed(x)).map(x=>x.id)
    setEditing(next);setStep(Math.max(0, Math.min(6, Number(next.wizardStep) || 0)))
    if(row) setCampaignId(row.id)
  }
  function update(patch: RecordRow) { if(editing) {setEditing({...editing,...patch});setSimulation(false);setRestPreview(null);setIssue('')} }
  const validate = (i: number) => validateCampaignStep(editing, i, agents, audience)
  function advance() {
    const error = validate(step)
    if(error) {setIssue(error);return}
    const nextStep = Math.min(6,step+1)
    setStep(nextStep)
    if(editing) { const next: RecordRow = {...editing,wizardStep:nextStep}; setEditing(next); if(next.status==='draft' || !campaigns.some(c=>c.id===next.id)) write(next) }
    setIssue('')
  }
  function save() {
    if(!editing) return
    write({...editing,name:text(editing.name).trim(),contactIds:audience,wizardStep:step})
    setCampaignId(editing.id);setEditing(null);setIssue('');setNotice(editing.status==='draft'?'Черновик сохранён.':'Кампания сохранена.')
  }
  const start = () => {
    if(!editing) return
    for(let i=0;i<names.length;i++){const error = validate(i);if(error){setStep(i);setIssue(error);return}}
    const item=sharedShape({...editing,contactIds:audience,wizardStep:6,status:editing.launch.mode==='scheduled'?'scheduled':'active',demo:true})
    write(item);setCampaignId(item.id);setEditing(null);setNotice('Демо-кампания сохранена. Реальные звонки не выполняются.')
  }
  async function importAudience(file:File) {
    if(!editing) return
    const targetId = editing.id
    try {
      if(file.size>2_000_000) throw new Error('Для демо загрузите CSV размером до 2 МБ.')
      const rows = parseCsv(await file.text()); const header=rows.shift()||[]
      const phoneColumn=header.findIndex(h=>/^(phone|telephone|телефон|номер)$/i.test(h))
      const nameColumn=header.findIndex(h=>/^(name|имя|контакт|название|компания)$/i.test(h))
      const consentColumn=header.findIndex(h=>/^(consent|согласие)$/i.test(h))
      if (phoneColumn<0) throw new Error('В заголовке CSV нужна колонка «Телефон» или phone.')
      const newBase=id();const added:RecordRow[]=[];const uniq=new Set<string>()
      for(const row of rows) {
        const phone=normalizePhone(row[phoneColumn])
        if(!phone || uniq.has(phone) || blockedPhones.has(phone)) continue
        uniq.add(phone);const name=row[nameColumn]||'Контакт'
        const rawConsent=text(row[consentColumn]).toLowerCase()
        const consent=['granted','yes','да'].includes(rawConsent)?'granted':['revoked','opt-out','отказ'].includes(rawConsent)?'revoked':'unknown'
        added.push({id:id(),baseId:newBase,name,phone,consent,optOut:consent==='revoked',fields:Object.fromEntries(header.map((h,i)=>[h,row[i]??'']))})
      }
      if(!added.length) throw new Error('В CSV нет доступных контактов с корректными номерами.')
      const base = {id:newBase,name:file.name,contactIds:added.map(c=>c.id),contacts:added}
      setData((old:RecordRow)=>({...old,contacts:[...arr(old.contacts),...added],contactBases:[...arr(old.contactBases || old.bases),base]}))
      setEditing(prev=>prev?.id===targetId ? {...prev,baseId:newBase,contactIds:added.filter(contactAllowed).map(x=>x.id)}:prev)
      setNotice('Импортировано: '+added.length+'. С согласием: '+added.filter(contactAllowed).length+'. Пропущено: '+(rows.length-added.length)+'.')
    } catch (error) {setIssue(String((error as Error).message))}
  }
  async function loadKnowledge(file: File) {
    if(!editing) return
    const targetId=editing.id, kind=file.name.split('.').pop()?.toLowerCase()
    try {
      if(!kind || !['csv','json','md','markdown'].includes(kind)) throw new Error('Поддерживаются только файлы CSV, JSON и Markdown.')
      if(file.size>250_000) throw new Error('Для демо загрузите справочник до 250 КБ.')
      const content=await file.text();if(kind==='json') JSON.parse(content)
      const row={id:id(),name:file.name,kind,content}
      setData((old:RecordRow)=>({...old,knowledge:[...arr(old.knowledge),row]}))
      setEditing(prev=>prev?.id===targetId?{...prev,knowledgeIds:[...(prev?.knowledgeIds || []),row.id]}:prev)
      setIssue('')
    } catch(error) {setIssue((error as Error).message)}
  }
  const storeAgent = () => {
    if(!agent) return
    if(!text(agent.name).trim() || !text(agent.role).trim() || !agent.voice || !agent.language || !Number.isFinite(Number(agent.pace)) || Number(agent.pace)<0.5 || Number(agent.pace)>2){setIssue('Укажите имя, должность, голос, язык и темп от 0,5 до 2.');return}
    const next: RecordRow={...agent,name:text(agent.name).trim()}
    setData((old:RecordRow)=>{
      const current=arr(old.agents);return {...old,agents:current.some(a=>a.id===next.id)?current.map(a=>a.id===next.id?next:a):[...current,next]}
    })
    setAgent(null);setNotice('Агент сохранён.');setIssue('')
  }
  const updateAgent = (p:RecordRow) => {if(agent){setAgent({...agent,...p});setIssue('')}}
  const changeStatus = (row:RecordRow,status:string) => {write({...campaignState(row),status});setNotice(status==='paused'?'Демо-кампания на паузе.':status==='stopped'?'Демо-кампания остановлена.':'Демо-кампания активна.')}
  const chooseTab=(next:'campaigns'|'agents')=>{setTab(next);setIssue('');setNotice('');setEditing(null);setAgent(null)}
  const editAgent=(a?:RecordRow)=>{setAgent(a ? {...blankAgent(),...a} : blankAgent());setAgentTest(false);setNotice('');setIssue('')}
  return <div className="campaigns-screen"><div className="page-title"><div><p className="eyebrow">КОНФИГУРАЦИЯ</p><h1>Агенты и кампании</h1><p>Создавайте агентов, настройте сценарий и подготовьте безопасную симуляцию.</p></div></div>
    <nav className="tabs" aria-label="Агенты и кампании"><button type="button" aria-pressed={tab==='campaigns'} onClick={()=>chooseTab('campaigns')}>Кампании</button><button type="button" aria-pressed={tab==='agents'} onClick={()=>chooseTab('agents')}>AI-агенты</button></nav>
    {notice&&<p role="status">{notice}</p>}{issue&&!editing&&<p role="alert">{issue}</p>}
    {tab==='campaigns'
      ? editing
        ? <Wizard c={editing} {...{ agents, profiles, bases, allowedById, audience, knowledge, search, setSearch, kbSearch, setKbSearch, update, setData, importAudience, loadKnowledge, setIssue, restPreview, setRestPreview, validate, simulation, setSimulation, setStep, step, setEditing, issue, advance, save, start }} />
        : <CampaignTable {...{ campaigns, agents, campaignId, open, write, changeStatus, setStep }} />
      : agent
        ? <AgentEditor a={agent} {...{ updateAgent, setAgent, agentTest, setAgentTest, setIssue, storeAgent }} />
        : <AgentCatalog {...{ agents, campaigns, editAgent, setAgentTest, setData, setNotice }} />}
  </div>
}