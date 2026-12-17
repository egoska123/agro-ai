import type { Dispatch, SetStateAction } from 'react'
export type RecordRow = Record<string, any>
export interface Props { data: RecordRow; setData: Dispatch<SetStateAction<any>>; campaignId: string; setCampaignId: (id: string) => void }
export const names = ['Основное', 'Аудитория', 'Сценарий и база знаний', 'Собираемые данные', 'Воронка и правила', 'Внешние инструменты', 'Телефония и запуск']
export const statuses: Record<string, string> = { draft: 'Черновик', scheduled: 'Запланирована', active: 'Активна', paused: 'На паузе', waiting: 'Ожидает перезвонов', completed: 'Завершена', stopped: 'Остановлена' }
export const kinds = ['string', 'number', 'boolean', 'enum', 'datetime']
export const directions = ['Повторная попытка', 'Согласованный перезвон', 'Проверка менеджером', 'Завершить обработку', 'Запретить обзвон', 'Назначить этап']
export const ops = ['равно', 'не равно', 'больше', 'меньше', 'заполнено', 'не заполнено']
export const id = () => globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2)
export const arr = (value: any): RecordRow[] => Array.isArray(value) ? value : []
export const text = (value: any) => typeof value === 'string' ? value : ''
export const title = (row: RecordRow) => row.name || row.title || 'Без названия'
export const blankAgent = () => ({ id: id(), name: '', role: '', description: '', avatar: '🌾', voice: 'Алина · демо', language: 'ru-RU', style: 'Доброжелательный и деловой', pace: 1, instructions: '', limits: '', status: 'active' })
export const blankStage = () => ({ id: id(), name: '', goal: '', instructions: '', phrases: '', questions: '', collect: '', branches: [], end: '' })
export const blankField = () => ({ id: id(), key: '', name: '', type: 'string', required: false, description: '', options: '', unit: '' })
export const blankTool = () => ({ id: id(), name: '', description: '', method: 'GET', url: '', operation: 'read', auth: 'none', queryKeys: '', headerKeys: '', inputs: '', bodyFields: '', response: '', mapping: '', when: '', onError: '', timeoutMs: 3000 })
export const blankSettings = () => ({ profileId: '', number: '', timezone: 'Europe/Moscow', from: '09:00', to: '18:00', limit: 30, attempts: 2, interval: 60, mode: 'manual', startsAt: '' })
export const fresh = () => ({ id: id(), name: '', goal: '', description: '', agentId: '', status: 'draft', template: '', wizardStep: 0, contactIds: [], stages: [], fields: [], groups: [], funnel: [], rules: [], knowledgeIds: [], tools: [], launch: blankSettings(), createdAt: new Date().toISOString() })
export const campaignState = (row: RecordRow): RecordRow => {
  const stageRows=arr(row.scenario?.stages ?? row.stages)
  const status=Object.keys(statuses).find(x=>statuses[x]===row.status)||row.status||'draft'
  return { ...fresh(), ...row, name: row.name || row.title || '', status, stages: stageRows.filter(s=>typeof s==='object'&&s!==null), funnel:row.funnel ?? stageRows.filter(s=>typeof s==='string').map((name,i)=>({id:'seed-'+i,name})), fields: arr(row.fields ?? row.schema?.fields), groups: arr(row.groups ?? row.schema?.groups), contactIds:Array.isArray(row.contactIds)?row.contactIds:[], launch: { ...blankSettings(), ...(row.launch || {}) } }
}
export const sharedShape = (row: RecordRow):RecordRow => ({ ...row, scenario: { ...(row.scenario || {}), goal: row.conversationGoal, instructions: row.instructions, stages: row.stages }, schema: { ...(row.schema || {}), fields: row.fields, groups: row.groups }, contactCount: row.contactIds.length, audience: { ...(row.audience || {}), contactIds: row.contactIds } })
export const sampleValue = (f: RecordRow) => f.type === 'number' ? 42 : f.type === 'boolean' ? true : f.type === 'datetime' ? '2027-01-20T10:00:00+03:00' : f.type === 'enum' ? (Array.isArray(f.options) ? f.options[0] : text(f.options).split(',')[0].trim()) || 'Значение' : 'Пример'
export const keys = /^[A-Za-z_][A-Za-z0-9_]*$/
export function checkFields(fields: RecordRow[]) {
  return fields.some(f => !text(f.name).trim() || !keys.test(text(f.key)) || (f.type === 'enum' && !(Array.isArray(f.options) ? f.options.some(Boolean) : text(f.options).split(',').some(v => v.trim())))) || new Set(fields.map(f=>f.key)).size !== fields.length
}
export function safeEndpoint(raw: unknown) {
  try { const u = new URL(text(raw)); return u.protocol === 'https:' && !u.username && !u.password && !u.search && !u.hash } catch { return false }
}
export function templateConfig() {
  const initial = { ...blankStage(), name:'Знакомство', goal:'Уточнить, удобно ли говорить', questions:'Удобно ли сейчас обсудить предложения?', branches: [] as RecordRow[] }
  const offer = { ...blankStage(), name:'Позиции поставщика', goal:'Собрать предложения по доступным культурам', questions:'Какие культуры в наличии? Какой объём и цена по каждой?', collect:'products', end:'Подтверждены условия, получен отказ или согласован перезвон' }
  initial.branches = [{id:id(), condition:'Собеседнику удобно говорить', targetId:offer.id}]
  return { template:'agro', goal:'Собрать коммерческие предложения от поставщиков сельхозкультур', conversationGoal:'Уточнить позиции, объём, цену и отгрузку', instructions:'Если собеседник уже ответил, не повторяй вопрос. Не придумывай отсутствующие цифры. Просьба больше не звонить имеет приоритет.', stages:[initial,offer],
    fields:[{...blankField(), name:'Условия отгрузки', key:'delivery_terms'}],
    groups:[{ id:id(), name:'Товарные позиции', key:'products', fields:[{...blankField(),name:'Культура',key:'product',required:true},{...blankField(),name:'Объём',key:'volume',type:'number',unit:'т',required:true},{...blankField(),name:'Цена',key:'price',type:'number',unit:'₽/т'},{...blankField(),name:'НДС включён',key:'vat',type:'boolean'},{...blankField(),name:'Качество',key:'quality'},{...blankField(),name:'Условия отгрузки',key:'delivery_terms'}]}],
    funnel:[{id:'qualified',name:'Есть предложение',color:'#16a34a',description:'Получена хотя бы одна позиция',condition:'Товарные позиции заполнены',action:'Проверка менеджером'},{id:'callback',name:'Перезвон',color:'#d97706',description:'Согласован повторный разговор',condition:'Запрошен перезвон',action:'Согласованный перезвон'},{id:'rejected',name:'Отказ',color:'#dc2626',description:'Не звонить повторно',condition:'Просьба больше не звонить',action:'Запретить обзвон'}] }
}
export function validateCampaignStep(c: RecordRow | null, i: number, agents: RecordRow[], audience: string[]) {
    if (!c) return ''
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
