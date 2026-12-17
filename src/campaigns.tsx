import React, { useState } from 'react'
import type { ReactNode } from 'react'

type RecordRow = Record<string, any>
interface Props { data: RecordRow; setData: React.Dispatch<React.SetStateAction<any>>; campaignId: string; setCampaignId: (id: string) => void }
const names = ['Основное', 'Аудитория', 'Сценарий и база знаний', 'Собираемые данные', 'Воронка и правила', 'Внешние инструменты', 'Телефония и запуск']
const statuses: Record<string, string> = { draft: 'Черновик', scheduled: 'Запланирована', active: 'Активна', paused: 'На паузе', waiting: 'Ожидает перезвонов', completed: 'Завершена', stopped: 'Остановлена' }
const kinds = ['string', 'number', 'boolean', 'enum', 'datetime']
const directions = ['Повторная попытка', 'Согласованный перезвон', 'Проверка менеджером', 'Завершить обработку', 'Запретить обзвон', 'Назначить этап']
const ops = ['равно', 'не равно', 'больше', 'меньше', 'заполнено', 'не заполнено']
const id = () => globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2)
const arr = (value: any): RecordRow[] => Array.isArray(value) ? value : []
const text = (value: any) => typeof value === 'string' ? value : ''
const title = (row: RecordRow) => row.name || row.title || 'Без названия'
const blankAgent = () => ({ id: id(), name: '', role: '', description: '', avatar: '🌾', voice: 'Алина · демо', language: 'ru-RU', style: 'Доброжелательный и деловой', pace: 1, instructions: '', limits: '', status: 'active' })
const blankStage = () => ({ id: id(), name: '', goal: '', instructions: '', phrases: '', questions: '', collect: '', branches: [], end: '' })
const blankField = () => ({ id: id(), key: '', name: '', type: 'string', required: false, description: '', options: '', unit: '' })
const blankTool = () => ({ id: id(), name: '', description: '', method: 'GET', url: '', operation: 'read', auth: 'none', queryKeys: '', headerKeys: '', inputs: '', bodyFields: '', response: '', mapping: '', when: '', onError: '', timeoutMs: 3000 })
const blankSettings = () => ({ profileId: '', number: '', timezone: 'Europe/Moscow', from: '09:00', to: '18:00', limit: 30, attempts: 2, interval: 60, mode: 'manual', startsAt: '' })
const fresh = () => ({ id: id(), name: '', goal: '', description: '', agentId: '', status: 'draft', template: '', wizardStep: 0, contactIds: [], stages: [], fields: [], groups: [], funnel: [], rules: [], knowledgeIds: [], tools: [], launch: blankSettings(), createdAt: new Date().toISOString() })
const campaignState = (row: RecordRow): RecordRow => {
  const stageRows=arr(row.scenario?.stages ?? row.stages)
  const status=Object.keys(statuses).find(x=>statuses[x]===row.status)||row.status||'draft'
  return { ...fresh(), ...row, name: row.name || row.title || '', status, stages: stageRows.filter(s=>typeof s==='object'&&s!==null), funnel:row.funnel ?? stageRows.filter(s=>typeof s==='string').map((name,i)=>({id:'seed-'+i,name})), fields: arr(row.fields ?? row.schema?.fields), groups: arr(row.groups ?? row.schema?.groups), contactIds:Array.isArray(row.contactIds)?row.contactIds:[], launch: { ...blankSettings(), ...(row.launch || {}) } }
}
const sharedShape = (row: RecordRow):RecordRow => ({ ...row, scenario: { ...(row.scenario || {}), goal: row.conversationGoal, instructions: row.instructions, stages: row.stages }, schema: { ...(row.schema || {}), fields: row.fields, groups: row.groups }, contactCount: row.contactIds.length, audience: { ...(row.audience || {}), contactIds: row.contactIds } })
const avatarIsImage = (value: string) => value.startsWith('data:image/')
function Avatar({ avatar }: { avatar?: string }) { return avatar && avatarIsImage(avatar) ? <img src={avatar} alt="" width={28} height={28} style={{ borderRadius: '50%', objectFit: 'cover' }} /> : <span aria-hidden="true">{avatar || '🎙️'}</span> }
function Input({ label, children }: { label: string; children: ReactNode }) { return <label className="field"><span>{label}</span>{children}</label> }
function Scroller({ children }: { children: ReactNode }) { return <div className="table-scroll">{children}</div> }
function change(rows: RecordRow[], index: number, patch: RecordRow) { return rows.map((row, i) => i === index ? { ...row, ...patch } : row) }
function remove(rows: RecordRow[], index: number) { return rows.filter((_, i) => i !== index) }
function move(rows: RecordRow[], i: number, offset: number) { const j = i + offset; if (j < 0 || j >= rows.length) return rows; const next = [...rows]; [next[i], next[j]] = [next[j], next[i]]; return next }
function Lines({ row, onChange, fields }: { row: RecordRow; onChange: (p: RecordRow) => void; fields: string[][] }) {
  return <div className="grid">{fields.map(([key,label,mode = 'text', hint]) => <Input key={key} label={label}>{mode === 'area' ? <textarea placeholder={hint} value={row[key] ?? ''} onChange={(e) => onChange({ [key]: e.target.value })} /> : <input type={mode} placeholder={hint} value={row[key] ?? ''} onChange={(e) => onChange({ [key]: mode === 'number' && e.target.value !== '' ? +e.target.value : e.target.value })} />}</Input>)}</div>
}
function ListEditor({ rows, label, add, onChange, order, children }: { rows: RecordRow[]; label: string; add: () => RecordRow; onChange: (rows: RecordRow[]) => void; order?: boolean; children: (row: RecordRow, modify: (p: RecordRow) => void, index: number) => ReactNode }) {
  return <div>{rows.map((row, i) => <fieldset className="panel" key={row.id || i} style={{marginBlock:'0.75rem', minWidth:0}}>
    <legend>{row.name || label + ' ' + (i + 1)}</legend>
    {children(row, (p) => onChange(change(rows,i,p)),i)}
    <div className="toolbar" style={{marginTop:'0.55rem'}}>
      {order && <><button type="button" disabled={!i} aria-label={'Поднять: ' + (row.name || label)} onClick={() => onChange(move(rows,i,-1))}>↑</button><button type="button" disabled={i === rows.length - 1} aria-label={'Опустить: ' + (row.name || label)} onClick={() => onChange(move(rows,i,1))}>↓</button></>}
      <button type="button" onClick={() => onChange(remove(rows,i))}>Удалить: {row.name || label.toLowerCase()}</button>
    </div>
  </fieldset>)}<button type="button" onClick={() => onChange([...rows,add()])}>Добавить: {label.toLowerCase()}</button></div>
}
function Fields({ rows, onChange }: { rows: RecordRow[]; onChange: (r: RecordRow[]) => void }) {
  return <ListEditor rows={rows} label="Поле" add={blankField} onChange={onChange}>{(row, update) => <>
    <Lines row={row} onChange={update} fields={[[ 'name','Название поля' ],['key','Ключ поля','text','например, product_name'],['description','Как извлечь поле','area'],['unit','Единица измерения']]} />
    <div className="grid"><Input label="Тип"><select value={row.type || 'string'} onChange={(e) => update({type:e.target.value})}>{kinds.map((k) => <option key={k}>{k}</option>)}</select></Input>
    <Input label="Обязательное поле"><input type="checkbox" checked={!!row.required} onChange={(e) => update({required:e.target.checked})} /></Input>
    {row.type === 'enum' && <Input label="Допустимые значения через запятую"><input value={Array.isArray(row.options) ? row.options.join(', ') : row.options || ''} onChange={(e) => update({options:e.target.value})} /></Input>}</div>
  </>}</ListEditor>
}
const sampleValue = (f: RecordRow) => f.type === 'number' ? 42 : f.type === 'boolean' ? true : f.type === 'datetime' ? '2027-01-20T10:00:00+03:00' : f.type === 'enum' ? (Array.isArray(f.options) ? f.options[0] : text(f.options).split(',')[0].trim()) || 'Значение' : 'Пример'
const keys = /^[A-Za-z_][A-Za-z0-9_]*$/
function checkFields(fields: RecordRow[]) {
  return fields.some(f => !text(f.name).trim() || !keys.test(text(f.key)) || (f.type === 'enum' && !(Array.isArray(f.options) ? f.options.some(Boolean) : text(f.options).split(',').some(v => v.trim())))) || new Set(fields.map(f=>f.key)).size !== fields.length
}
function contactAllowed(c: RecordRow) { return c.consent==='granted' && !(c.blocked || c.doNotCall || c.dnc || c.optOut || c.status === 'blocked' || c.status === 'opt_out') }
function normalizePhone(raw: unknown) {
  const clean = text(raw).trim(); const digits = clean.replace(/\D/g,'')
  if (/^\+?[\d\s().\-]+$/.test(clean)) {
    if (clean.startsWith('+') && /^[1-9]\d{6,14}$/.test(digits)) return '+' + digits
    if (/^[78]\d{10}$/.test(digits)) return '+7' + digits.slice(1)
    if (/^9\d{9}$/.test(digits)) return '+7' + digits
  }
  return ''
}
function parseCsv(src: string) {
  const body = src.replace(/^\uFEFF/, '')
  const header = body.split(/\r?\n/,1)[0].replace(/"[^"]*"/g,'')
  const sep = header.includes(';') ? ';' : header.includes('\t') ? '\t' : ','
  const table: string[][] = []; let line: string[] = [], cell = '', quoted = false
  for (let i=0;i<body.length;i++) {
    const v=body[i]
    if (v === '"') { if (quoted && body[i+1] === '"') { cell += '"'; i++ } else quoted = !quoted }
    else if (!quoted && v === sep) { line.push(cell.trim()); cell='' }
    else if (!quoted && (v === '\r' || v === '\n')) { if(v==='\r' && body[i+1]==='\n') i++; line.push(cell.trim()); if(line.some(Boolean)) table.push(line); line=[];cell='' }
    else cell += v
  }
  if (quoted) throw new Error('В CSV осталась незакрытая кавычка.')
  line.push(cell.trim()); if (line.some(Boolean)) table.push(line)
  return table
}
function safeEndpoint(raw: unknown) {
  try { const u = new URL(text(raw)); return u.protocol === 'https:' && !u.username && !u.password && !u.search && !u.hash } catch { return false }
}
function templateConfig() {
  const initial = { ...blankStage(), name:'Знакомство', goal:'Уточнить, удобно ли говорить', questions:'Удобно ли сейчас обсудить предложения?', branches: [] as RecordRow[] }
  const offer = { ...blankStage(), name:'Позиции поставщика', goal:'Собрать предложения по доступным культурам', questions:'Какие культуры в наличии? Какой объём и цена по каждой?', collect:'products', end:'Подтверждены условия, получен отказ или согласован перезвон' }
  initial.branches = [{id:id(), condition:'Собеседнику удобно говорить', targetId:offer.id}]
  return { template:'agro', goal:'Собрать коммерческие предложения от поставщиков сельхозкультур', conversationGoal:'Уточнить позиции, объём, цену и отгрузку', instructions:'Если собеседник уже ответил, не повторяй вопрос. Не придумывай отсутствующие цифры. Просьба больше не звонить имеет приоритет.', stages:[initial,offer],
    fields:[{...blankField(), name:'Условия отгрузки', key:'delivery_terms'}],
    groups:[{ id:id(), name:'Товарные позиции', key:'products', fields:[{...blankField(),name:'Культура',key:'product',required:true},{...blankField(),name:'Объём',key:'volume',type:'number',unit:'т',required:true},{...blankField(),name:'Цена',key:'price',type:'number',unit:'₽/т'},{...blankField(),name:'НДС включён',key:'vat',type:'boolean'},{...blankField(),name:'Качество',key:'quality'},{...blankField(),name:'Условия отгрузки',key:'delivery_terms'}]}],
    funnel:[{id:'qualified',name:'Есть предложение',color:'#16a34a',description:'Получена хотя бы одна позиция',condition:'Товарные позиции заполнены',action:'Проверка менеджером'},{id:'callback',name:'Перезвон',color:'#d97706',description:'Согласован повторный разговор',condition:'Запрошен перезвон',action:'Согласованный перезвон'},{id:'rejected',name:'Отказ',color:'#dc2626',description:'Не звонить повторно',condition:'Просьба больше не звонить',action:'Запретить обзвон'}] }
}
export default function Campaigns({data,setData,campaignId,setCampaignId}:Props) {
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
  const contacts = arr(data.contacts)
  const bases = arr(data.contactBases || data.bases)
  const direct = editing?.baseId ? bases.find(b => b.id === editing?.baseId) : null
  const allContacts = [...new Map([...bases.flatMap(b=>arr(b.contacts)),...contacts].map(c=>[c.id,c])).values()]
  const localAudience = (editing?.baseId ? arr(direct?.contacts).length ? arr(direct?.contacts) : allContacts.filter(c=>c.baseId===editing.baseId || direct?.contactIds?.includes(c.id)) : allContacts)
  const allowedById = new Map<string,RecordRow>()
  const seenPhone = new Set<string>()
  const blockedPhones = new Set<string>(allContacts.filter(c=>c.consent==='revoked' || c.blocked || c.doNotCall || c.dnc || c.optOut || c.status==='blocked' || c.status==='opt_out').map(c=>normalizePhone(c.phone)).filter(Boolean))
  for (const blocked of arr(data.refusals || data.blocklist)) {
    const phone = normalizePhone(blocked.phone || allContacts.find(c=>c.id===blocked.contactId)?.phone)
    if (phone) blockedPhones.add(phone)
  }
  for (const c of localAudience) {
    const phone = normalizePhone(c.phone)
    if (contactAllowed(c) && phone && !seenPhone.has(phone) && !blockedPhones.has(phone)) { allowedById.set(c.id,c); seenPhone.add(phone) }
  }
  const audience = editing ? (Array.isArray(editing.contactIds) ? editing.contactIds : []).filter((c: string) => allowedById.has(c)) : []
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
  function validate(i: number) {
    if (!editing) return ''
    const c = editing
    if (i===0 && (!text(c.name).trim() || !text(c.goal).trim() || !agents.some(a=>a.id===c.agentId && a.status!=='archived'))) return 'Укажите название, цель и действующего агента.'
    if (i===1 && !audience.length) return 'Выберите хотя бы один доступный контакт с корректным номером.'
    if (i===2 && (!c.stages.length || c.stages.some((s:RecordRow)=>!text(s.name).trim() || !text(s.goal).trim() || arr(s.branches).some(b=>!text(b.condition).trim() || (b.targetId!=='end' && !c.stages.some((t:RecordRow)=>t.id===b.targetId)))))) return 'Добавьте этап с целью. Для каждой ветки укажите условие и существующий этап либо завершение.'
    if (i===3 && (!c.fields.length && !c.groups.length || checkFields(c.fields) || new Set([...c.fields,...c.groups].map((x:RecordRow)=>x.key)).size !== c.fields.length+c.groups.length || c.groups.some((g:RecordRow)=>!text(g.name).trim() || !keys.test(text(g.key)) || !arr(g.fields).length || checkFields(arr(g.fields)) || arr(g.fields).some(f=>f.key==='item_id')))) return 'Добавьте поля с названием и уникальным латинским ключом. Для enum нужны варианты, для каждой таблицы — поля (item_id добавляется автоматически).'
    if (i===4 && (!c.funnel.length || c.funnel.some((f:RecordRow)=>!text(f.name).trim()) || c.rules.some((r:RecordRow)=>!text(r.name).trim() || !r.action || !arr(r.conditions).length || arr(r.conditions).some(x=>!text(x.field).trim() || (!['заполнено','не заполнено'].includes(x.op) && !text(x.value).trim())) || (r.action==='Назначить этап' && !c.funnel.some((f:RecordRow)=>f.id===r.stageId))))) return 'Назовите этапы воронки. Для каждого правила нужны название, условие и действие.'
    if (i===5 && c.tools.some((t:RecordRow)=>!text(t.name).trim() || !safeEndpoint(t.url))) return 'Инструменту необходимы название и HTTPS-адрес без логина, пароля, query и фрагмента.'
    const l = c.launch
    if(i===6 && (!l.from || !l.to || l.from >= l.to || !l.timezone || ![l.limit,l.attempts,l.interval].every(x=>Number.isSafeInteger(x)&&x>0) || l.attempts>10)) return 'Укажите рабочее окно в пределах дня, часовой пояс, положительные лимит и интервал, от 1 до 10 попыток.'
    if(i===6 && l.mode==='scheduled' && (!l.startsAt || !Number.isFinite(Date.parse(l.startsAt)) || Date.parse(l.startsAt) <= Date.now())) return 'Для запланированного запуска выберите будущую дату.'
    return ''
  }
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
  const showCampaignList = () => <section className="panel" aria-label="Список кампаний"><div className="toolbar"><h2>Кампании</h2><button type="button" className="primary" onClick={()=>open()}>Новая кампания</button></div>
    {campaigns.length ? <Scroller><table><thead><tr>{['Кампания','Агент','Статус','Контакты','Прогресс','Активные','Перезвоны','Создана','Действия'].map(h=><th key={h} scope="col">{h}</th>)}</tr></thead><tbody>
    {campaigns.map(c=>{const assigned=agents.find(a=>a.id===c.agentId);const number=c.contactCount ?? c.contactIds?.length ?? 0;const processed=c.processed ?? c.processedCount ?? 0;return <tr key={c.id}>
      <td><button type="button" aria-current={campaignId===c.id?'true':undefined} onClick={()=>open(c)}>{title(c)}</button></td><td>{assigned ? <><Avatar avatar={assigned.avatar} /> {title(assigned)}</>:'Не назначен'}</td><td>{statuses[c.status] || c.status || 'Черновик'}</td><td>{number}</td><td>{processed} / {number}</td><td>{c.activeCalls??0}</td><td>{c.callbacks??c.callbackCount??0}</td><td>{Number.isFinite(Date.parse(c.createdAt))?new Date(c.createdAt).toLocaleDateString('ru-RU'):'—'}</td>
      <td><div className="toolbar"><button type="button" aria-label={'Редактировать '+title(c)} onClick={()=>open(c)}>Изменить</button><button type="button" aria-label={'Дублировать '+title(c)} onClick={()=>{const copy={...campaignState(c),id:id(),name:title(c)+' (копия)',status:'draft',createdAt:new Date().toISOString(),wizardStep:0,processed:0,processedCount:0,activeCalls:0,callbacks:0,callbackCount:0};write(copy);open(copy)}}>Дублировать</button>
      {['draft','stopped','completed','Черновик'].includes(c.status) && <button type="button" onClick={()=>{open(c);setStep(6)}}>К запуску</button>}
      {['active','waiting','scheduled'].includes(c.status) && <button type="button" onClick={()=>changeStatus(c,'paused')}>Пауза</button>}
      {c.status==='paused' && <button type="button" onClick={()=>changeStatus(c,'active')}>Возобновить</button>}
      {['active','paused','scheduled','waiting'].includes(c.status) && <button type="button" onClick={()=>changeStatus(c,'stopped')}>Остановить</button>}</div></td>
    </tr>})}
    </tbody></table></Scroller>:<p>Кампаний пока нет. Создайте первую с нуля или по шаблону «Агрозакупки».</p>}</section>
  const showAgents = () => <section className="panel" aria-label="Каталог AI-агентов"><div className="toolbar"><h2>AI-агенты</h2><button type="button" className="primary" onClick={()=>editAgent()}>Новый агент</button></div>
    {agents.length ? <div className="grid">{agents.map(a=><article className="panel" key={a.id}><h3><Avatar avatar={a.avatar} /> {title(a)}</h3><p>{a.role || a.position || 'Голосовой менеджер'} · {a.voice || 'Демо-голос'}</p><p>{a.description}</p><p>Кампаний: {campaigns.filter(c=>c.agentId===a.id).length} · {a.status==='archived'?'В архиве':'Доступен'}</p><div className="toolbar">
      <button type="button" onClick={()=>editAgent(a)}>Изменить</button><button type="button" onClick={()=>editAgent({...a,id:id(),name:title(a)+' (копия)',status:'active'})}>Дублировать</button><button type="button" onClick={()=>{editAgent(a);setAgentTest(true)}}>Тест</button>
      <button type="button" onClick={()=>{setData((old:RecordRow)=>({...old,agents:arr(old.agents).map(x=>x.id===a.id?{...x,status:x.status==='archived'?'active':'archived'}:x)}));setNotice(a.status==='archived'?'Агент доступен.':'Агент архивирован. В существующих кампаниях назначение сохранено.')}}>{a.status==='archived'?'Восстановить':'Архивировать'}</button>
    </div></article>)}</div>:<p>Создайте переиспользуемого виртуального сотрудника.</p>}</section>
  const showAgentForm = (a:RecordRow) => <section className="panel" aria-label="Редактор AI-агента"><h2>{a.name || 'Новый агент'}</h2><Lines row={a} onChange={updateAgent} fields={[[ 'name','Имя агента' ],['role','Должность'],['description','Описание','area'],['style','Манера общения'],['instructions','Базовые инструкции','area'],['limits','Ограничения поведения','area']]} />
    <div className="grid"><Input label="Выбрать аватар"><select value={avatarIsImage(text(a.avatar))?'photo':a.avatar} onChange={e=>updateAgent({avatar:e.target.value})}><option>🌾</option><option>🎙️</option><option>👤</option><option>🤖</option>{avatarIsImage(text(a.avatar))&&<option value="photo">Загруженное фото</option>}</select></Input>
    <Input label="Загрузить фотографию"><input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{const f=e.target.files?.[0];if(!f)return;if(f.size>350_000 || !['image/png','image/jpeg','image/webp'].includes(f.type)){setIssue('Используйте PNG, JPEG или WebP до 350 КБ.');return}const reader=new FileReader();reader.onload=()=>setAgent(prev=>prev?.id===a.id?{...prev,avatar:String(reader.result)}:prev);reader.readAsDataURL(f)}} /></Input>
    <Input label="Голос"><select value={a.voice} onChange={e=>updateAgent({voice:e.target.value})}>{[...new Set(['Алина · демо','Максим · демо',a.voice].filter(Boolean))].map(v=><option key={v}>{v}</option>)}</select></Input>
    <Input label="Язык"><select value={a.language} onChange={e=>updateAgent({language:e.target.value})}><option value="ru-RU">Русский</option><option value="en-US">Английский</option></select></Input>
    <Input label="Темп речи"><input type="number" step=".1" min=".5" max="2" value={a.pace} onChange={e=>updateAgent({pace:e.target.value})} /></Input></div>
    <div className="toolbar"><button type="button" onClick={()=>setAgentTest(!agentTest)}>{agentTest?'Скрыть пример':'Тестовый диалог'}</button><button type="button" onClick={()=>{setAgent(null);setIssue('')}}>Отмена</button><button type="button" className="primary" onClick={storeAgent}>Сохранить агента</button></div>
    {agentTest&&<div className="panel"><strong>Текстовый пример, без звонка и синтеза</strong><p>{a.name||'Агент'}: {a.language==='en-US'?'Hello! Is now a good time to talk?':'Здравствуйте! Вам удобно сейчас говорить?'}</p><p>Тестовый контакт: {a.language==='en-US'?'Please call me back later.':'Перезвоните, пожалуйста, позже.'}</p></div>}
  </section>
  const showWizard = (c:RecordRow) => {
    const patchLaunch=(p:RecordRow)=>update({launch:{...c.launch,...p}})
    const selectContacts=(ids:string[])=>update({contactIds:[...new Set(ids)]})
    const selectedKnowledge=arr(data.knowledge).filter(k=>c.knowledgeIds?.includes(k.id))
    const preview=Object.fromEntries([...c.fields.map((f:RecordRow)=>[f.key||f.name||'field',sampleValue(f)]),...c.groups.map((g:RecordRow)=>[g.key||g.name||'items',[{item_id:'example-1',...Object.fromEntries(arr(g.fields).map(f=>[f.key||f.name||'field',sampleValue(f)]))}]])])
    const allowed = [...allowedById.values()].filter(x=>[title(x),x.phone].some(v=>text(v).toLowerCase().includes(search.trim().toLowerCase())))
    return <section className="panel" aria-label="Конструктор кампании">
      <div className="toolbar"><div><p>КОНСТРУКТОР · ШАГ {step+1} ИЗ {names.length}</p><h2>{c.name || 'Новая кампания'}</h2></div><button type="button" onClick={()=>{setEditing(null);setIssue('')}}>К списку</button></div>
      <nav className="tabs" aria-label="Шаги конструктора">{names.map((name,i)=><button type="button" key={name} aria-current={i===step?'step':undefined} aria-pressed={i===step} disabled={i>step} onClick={()=>{setStep(i);setIssue('')}}>{i+1}. {name}</button>)}</nav>
      <h3>{names[step]}</h3>
      {step===0&&<>
        <div className="toolbar"><button type="button" disabled={c.template==='agro'} onClick={()=>update(templateConfig())}>Шаблон «Агрозакупки»</button>{c.template==='agro'&&<small>Шаблон применён. Все поля можно изменить.</small>}</div>
        <Lines row={c} onChange={update} fields={[[ 'name','Название кампании' ],['goal','Цель обзвона'],['description','Описание','area']]} />
        <Input label="AI-агент"><select value={c.agentId} onChange={e=>update({agentId:e.target.value})}><option value="">Выберите агента</option>{agents.filter(a=>a.status!=='archived'||a.id===c.agentId).map(a=><option disabled={a.status==='archived'} key={a.id} value={a.id}>{title(a)}{a.status==='archived'?' (архив)':''}</option>)}</select></Input>
        {!agents.some(a=>a.status!=='archived')&&<p>Сохраните черновик, затем создайте агента на вкладке «AI-агенты».</p>}
      </>}
      {step===1&&<>
        <div className="grid"><Input label="Контактная база"><select value={c.baseId||''} onChange={e=>update({baseId:e.target.value,contactIds:[]})}><option value="">Все контакты</option>{bases.map(b=><option key={b.id} value={b.id}>{title(b)}</option>)}</select></Input>
        <Input label="Импортировать контакты из CSV"><input type="file" accept=".csv,text/csv" onChange={e=>{const f=e.target.files?.[0];if(f)void importAudience(f);e.target.value=''}} /></Input>
        <Input label="Найти контакт"><input type="search" value={search} onChange={e=>setSearch(e.target.value)} /></Input></div>
        <p>Выбрано: <strong>{audience.length}</strong>. Учитываются только контакты с согласием. Повторяющиеся и заблокированные номера исключены.</p>
        <button type="button" disabled={!allowed.length} onClick={()=>selectContacts([...audience,...allowed.map(a=>a.id)])}>Выбрать найденные</button>{' '}
        <button type="button" disabled={!audience.length} onClick={()=>selectContacts([])}>Снять выбор</button>
        {allowed.length ? <Scroller><table><thead><tr><th scope="col">Выбор</th><th scope="col">Контакт</th><th scope="col">Номер</th></tr></thead><tbody>{allowed.map(x=><tr key={x.id}><td><input aria-label={'Выбрать '+title(x)} type="checkbox" checked={audience.includes(x.id)} onChange={e=>selectContacts(e.target.checked?[...audience,x.id]:audience.filter((k:string)=>k!==x.id))} /></td><td>{title(x)}</td><td>{x.phone}</td></tr>)}</tbody></table></Scroller>:<p>Нет доступных контактов. Загрузите CSV или добавьте базу в разделе телефонии.</p>}
      </>}
      {step===2&&<>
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
      </>}
      {step===3&&<>
        <h4>Одиночные поля (1:1)</h4><Fields rows={c.fields} onChange={fields=>update({fields})} />
        <h4>Повторяемые таблицы (1:N)</h4><ListEditor rows={c.groups} onChange={groups=>update({groups})} label="Таблица" add={()=>({id:id(),name:'',key:'',fields:[]})}>{(g,modify)=><><Lines row={g} onChange={modify} fields={[[ 'name','Название таблицы' ],['key','Ключ таблицы']]} /><Fields rows={arr(g.fields)} onChange={fields=>modify({fields})} /></>}</ListEditor>
        <details><summary>Предпросмотр примера результатов</summary><Scroller><table><thead><tr>{[...c.fields,...c.groups].map((x:RecordRow,i:number)=><th key={x.id||i} scope="col">{x.name||x.key||'Новое поле'}</th>)}</tr></thead><tbody><tr>{[...c.fields,...c.groups].map((x:RecordRow,i:number)=><td key={x.id||i}>{JSON.stringify(preview[x.key||x.name||'field'])}</td>)}</tr></tbody></table></Scroller><pre>{JSON.stringify({result:preview,fields:c.fields,groups:c.groups},null,2)}</pre></details>
      </>}
      {step===4&&<>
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
      </>}
      {step===5&&<>
        <p>Здесь сохраняется только конфигурация. Не вводите ключи, пароли, заголовки со значениями или личные данные. Реальные REST-запросы из демо не отправляются.</p>
        <ListEditor rows={c.tools} onChange={tools=>update({tools})} label="REST-инструмент" add={blankTool}>{(t,mod)=><>
          <Lines row={t} onChange={mod} fields={[[ 'name','Название инструмента' ],['description','Описание для AI'],['url','HTTPS-адрес без параметров','url','https://example.com/v1/items'],['queryKeys','Имена query-параметров'],['headerKeys','Имена заголовков, без значений'],['inputs','Входные параметры и типы','area'],['bodyFields','Структура тела запроса','area'],['response','Схема ответа','area'],['mapping','Сопоставление полей','area'],['when','Условия вызова'],['onError','Что делать при ошибке']]} />
          <div className="grid"><Input label="HTTP-метод"><select value={t.method} onChange={e=>mod({method:e.target.value,operation:e.target.value==='GET'?'read':'write'})}>{['GET','POST','PUT','PATCH','DELETE'].map(m=><option key={m}>{m}</option>)}</select></Input>
          <Input label="Тип операции"><select value={t.operation} onChange={e=>mod({operation:e.target.value})}><option value="read">Чтение</option><option value="write">Запись</option></select></Input>
          <Input label="Авторизация (только тип)"><select value={t.auth} onChange={e=>mod({auth:e.target.value})}><option value="none">Не нужна</option><option value="bearer">Bearer · сервер</option><option value="api-key">API key · сервер</option><option value="basic">Basic · сервер</option></select></Input></div>
          <button type="button" onClick={()=>{if(!safeEndpoint(t.url)){setIssue('Для предпросмотра введите HTTPS-адрес без секретов или query.');return}setIssue('');setRestPreview(t.id)}}>Предпросмотр запроса</button>
          {restPreview===t.id&&<pre>{JSON.stringify({mode:'Предпросмотр: запрос не отправлен',method:t.method,url:t.url,queryKeys:t.queryKeys,headers:t.headerKeys,operation:t.operation,timeoutMs:3000,response:'Нет сетевого ответа'},null,2)}</pre>}
        </>}</ListEditor>
      </>}
      {step===6&&<>
        <p>Демо-режим. Нет подключения к реальной телефонии; действия не совершают звонков.</p>
        <div className="grid"><Input label="Профиль телефонии"><select value={c.launch.profileId} onChange={e=>patchLaunch({profileId:e.target.value,number:''})}><option value="">Симулятор без профиля</option>{profiles.map(p=><option key={p.id} value={p.id}>{title(p)}</option>)}</select></Input>
        <Input label="Исходящий номер"><select value={c.launch.number} onChange={e=>patchLaunch({number:e.target.value})}><option value="">Демо-номер</option>{(profiles.find(p=>p.id===c.launch.profileId)?.numbers || []).map((p:any)=>{const number=typeof p==='string'?p:p.number||p.phone;return number?<option key={number}>{number}</option>:null})}</select></Input>
        <Input label="Часовой пояс"><select value={c.launch.timezone} onChange={e=>patchLaunch({timezone:e.target.value})}>{[...new Set(['Europe/Moscow','Europe/Amsterdam','Asia/Yekaterinburg','Asia/Novosibirsk','Asia/Vladivostok','UTC',c.launch.timezone].filter(Boolean))].map(z=><option key={z}>{z}</option>)}</select></Input>
        <Input label="Режим запуска"><select value={c.launch.mode} onChange={e=>patchLaunch({mode:e.target.value})}><option value="manual">Вручную</option><option value="scheduled">По расписанию</option></select></Input></div>
        <Lines row={c.launch} onChange={patchLaunch} fields={[[ 'from','Рабочее окно с','time' ],['to','Рабочее окно до','time'],['limit','Лимит обзвона','number'],['attempts','Количество попыток','number'],['interval','Интервал между попытками, мин','number'],...(c.launch.mode==='scheduled'?[['startsAt','Дата запуска (локальное время браузера)','datetime-local']]:[])]} />
        <details><summary>Предпросмотр конфигурации</summary><p>{title(c)} · {agents.find(x=>x.id===c.agentId)?.name || 'Без агента'} · контакты: {audience.length} · этапы: {c.stages.length}</p><pre>{JSON.stringify({goal:c.goal,launch:c.launch,fields:c.fields,groups:c.groups,restTools:c.tools.map((x:RecordRow)=>x.name)},null,2)}</pre></details>
        <button type="button" onClick={()=>{for(let i=0;i<names.length;i++){const error=validate(i);if(error){setStep(i);setIssue(error);return}}setIssue('');setSimulation(true)}}>Проверить и симулировать</button>
        {simulation&&<p role="status">Конфигурация прошла проверку. Симуляция использует вымышленного собеседника и не набирает телефон.</p>}
      </>}
      {issue&&<p role="alert">{issue}</p>}
      <div className="toolbar" style={{marginTop:'1rem'}}><button type="button" disabled={!step} onClick={()=>{setStep(step-1);setIssue('')}}>Назад</button>
        <button type="button" onClick={save}>{c.status==='draft'?'Сохранить черновик':'Сохранить изменения'}</button>
        {step<6?<button type="button" className="primary" onClick={advance}>Продолжить</button>:<button type="button" className="primary" onClick={start}>{c.launch.mode==='scheduled'?'Запланировать демо':'Запустить демо-кампанию'}</button>}</div>
    </section>
  }
  return <div className="campaigns-screen"><div className="page-title"><div><p className="eyebrow">КОНФИГУРАЦИЯ</p><h1>Агенты и кампании</h1><p>Создавайте агентов, настройте сценарий и подготовьте безопасную симуляцию.</p></div></div>
    <nav className="tabs" aria-label="Агенты и кампании"><button type="button" aria-pressed={tab==='campaigns'} onClick={()=>chooseTab('campaigns')}>Кампании</button><button type="button" aria-pressed={tab==='agents'} onClick={()=>chooseTab('agents')}>AI-агенты</button></nav>
    {notice&&<p role="status">{notice}</p>}{issue&&!editing&&<p role="alert">{issue}</p>}
    {tab==='campaigns'?(editing?showWizard(editing):showCampaignList()):(agent?showAgentForm(agent):showAgents())}
  </div>
}
