import { useId, useMemo, useState } from 'react'
import type { KeyboardEvent } from 'react'

type RecordData = Record<string, any>
type Props = { data: any; setData: any; campaignId: string; setCampaignId: (id: string) => void }
type Field = { key: string; label: string }
type ResultRow = { call: RecordData; contact?: RecordData; values: RecordData; key: string }
type View = 'funnel' | 'structured' | 'optout' | 'exports'

const array = (value: any): RecordData[] => Array.isArray(value) ? value.filter(v => v && typeof v === 'object') : []
const record = (value: any): value is RecordData => !!value && typeof value === 'object' && !Array.isArray(value)
const asText = (value: any): string => {
  if (value === '' || value === null || value === undefined) return ''
  return typeof value === 'object' ? JSON.stringify(value) : typeof value === 'boolean' ? value ? 'Да' : 'Нет' : String(value)
}
const display = (value: any) => asText(value) || '—'
const idOf = (item?: RecordData) => String(item?.id ?? item?.contactId ?? item?.callId ?? '')
const campaignOf = (call: RecordData) => String(call.campaignId ?? call.campaign_id ?? call.campaign?.id ?? '')
const contactIdOf = (call: RecordData) => String(call.contactId ?? call.contact_id ?? call.contact?.id ?? '')
const dateOf = (call: RecordData) => call.startedAt ?? call.createdAt ?? call.timestamp ?? call.date ?? call.at
const dateSort = (call: RecordData) => new Date(dateOf(call) ?? 0).getTime() || 0
const prettyDate = (value: any) => {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? display(value) : date.toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' })
}
const titleOf = (item?: RecordData) => asText(item?.name ?? item?.label ?? item?.title ?? item?.fullName ?? item?.company)
const phoneOf = (item?: RecordData) => asText(item?.phone ?? item?.phoneNumber ?? item?.number ?? item?.to)
const contactFor = (call: RecordData, contacts: RecordData[]) => contacts.find(c => idOf(c) === contactIdOf(call) && !!idOf(c)) ?? call.contact
const nameFor = (call: RecordData, contact?: RecordData) => titleOf(contact) || asText(call.contactName ?? call.name) || phoneOf(contact) || phoneOf(call) || 'Без имени'
const statusOf = (call: RecordData) => String(call.status ?? call.outcome ?? call.resultStatus ?? '').toLowerCase().replace(/[\s-]+/g, '_')
const statusLabels: Record<string, string> = {
  completed: 'Завершён', success: 'Завершён', done: 'Завершён', answered: 'Ответил', connected: 'Ответил',
  no_answer: 'Нет ответа', unanswered: 'Нет ответа', busy: 'Занято', voicemail: 'Автоответчик', failed: 'Ошибка', error: 'Ошибка',
  in_progress: 'В процессе', ringing: 'Идёт набор', queued: 'В очереди', pending: 'В очереди', scheduled: 'Запланирован',
  opt_out: 'Не звонить', opted_out: 'Не звонить', dnc: 'Не звонить', skipped: 'Пропущен', declined: 'Отказ', cancelled: 'Отменён'
}
const statusText = (call: RecordData) => statusLabels[statusOf(call)] || display(call.status ?? call.outcome)
const optedStatuses = new Set(['opt_out','opted_out','do_not_call','dnc','optout'])
const pendingStatuses = new Set(['queued','pending','scheduled','draft','skipped','cancelled','canceled'])
const answeredStatuses = new Set(['completed','done','success','answered','connected','opted_out','opt_out','declined','successful'])
const extraction = (call: RecordData): any => call.extraction ?? call.structuredResult ?? call.structured ?? call.extracted ?? call.results ?? call.extractedData ?? call.fields ?? call.result
const rowOutput = (call: RecordData, many = false): RecordData[] => {
  if (many && Array.isArray(call.items)) return array(call.items).map(v => record(v.values) ? v.values : v)
  const value = extraction(call)
  if (Array.isArray(value)) return array(value).map(v => record(v.values) ? v.values : v)
  if (!record(value)) return []
  for (const key of ['rows','items','records','entities']) {
    if (Array.isArray(value[key])) return array(value[key]).map(v => record(v.values) ? v.values : v)
  }
  for (const key of ['values','fields','output','data','record','result']) {
    if (record(value[key])) return [value[key]]
    if (Array.isArray(value[key])) return array(value[key]).map(v => record(v.values) ? v.values : v)
  }
  if ('evidence' in value || 'confidence' in value || 'status' in value) {
    const { evidence, confidence, status, ...rest } = value
    return Object.keys(rest).length ? [rest] : []
  }
  return Object.keys(value).length ? [value] : []
}
const labels: Record<string, string> = { product: 'Продукт', volume: 'Объём', unit: 'Ед. изм.', delivery: 'Срок поставки', item_id: 'ID позиции' }

const fieldList = (campaign?: RecordData): Field[] => {
  const schema = campaign?.schema?.schema ?? campaign?.extractionSchema ?? campaign?.resultSchema ?? campaign?.schema
  const fields = campaign?.fields ?? schema?.fields ?? schema?.items?.fields ?? schema?.items?.properties ?? schema?.properties ?? (Array.isArray(schema) ? schema : null)
  if (Array.isArray(fields)) return fields.flatMap(f => {
    const key = typeof f === 'string' ? f : f?.key ?? f?.name ?? f?.id
    return key ? [{ key: String(key), label: String(f?.label ?? f?.title ?? f?.name ?? labels[key] ?? key) }] : []
  })
  if (record(fields)) return Object.entries(fields).map(([key,f]) => ({ key, label: String(f?.label ?? f?.title ?? key) }))
  return []
}
const optOutFlag = (item?: RecordData) => !!item && (
  item.optedOut === true || item.optOut === true || item.doNotCall === true || item.dnc === true || item.consent === 'revoked' ||
  optedStatuses.has(statusOf(item)) || !!(item.optOutAt ?? item.optedOutAt)
)
const evidenceFor = (call: RecordData) => call.evidence ?? extraction(call)?.evidence ?? call.extractionEvidence
const logsFor = (call: RecordData, data: any) => call.apiLogs ?? call.apiCalls ?? call.toolCalls ?? call.toolLogs ?? call.logs ??
  array(data?.apiLogs).filter(log => String(log.callId ?? log.call_id ?? '') === idOf(call))
const cellsFor = (fields: Field[], vals: RecordData) => fields.map(field => vals[field.key])
const fieldValue = (x: any) => record(x) && 'value' in x ? x.value : x

function csvValue(raw: any) {
  const s = asText(fieldValue(raw))
  const safe = typeof raw !== 'number' && /^[\s\uFEFF]*[=+\-@]/.test(s) ? "'" + s : s
  return '"' + safe.replace(/"/g, '""') + '"'
}
function download(name: string, type: string, body: string) {
  const url = URL.createObjectURL(new Blob([body], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000)
}

const Empty = ({ children }: { children: string }) => <p role="status" className="muted">{children}</p>
const views: { id: View; label: string }[] = [
  { id: 'funnel', label: 'Воронка' }, { id: 'structured', label: 'Структурированные данные' },
  { id: 'optout', label: 'Отписки' }, { id: 'exports', label: 'Экспорт' }
]

const groupsFor = (campaign?: RecordData) => array(campaign?.groups ?? campaign?.schema?.groups ?? campaign?.extractionSchema?.groups)
const groupKey = (group: RecordData) => String(group.key ?? group.id ?? group.name ?? '')
function rowsForGroup(call: RecordData, group: RecordData, onlyGroup: boolean) {
  const key = groupKey(group)
  const value = extraction(call)
  const candidates = [value?.[key], value?.data?.[key], value?.values?.[key], value?.groups?.[key], call.groups?.[key], call[key], onlyGroup && call.simulated ? call.items : undefined]
  return array(candidates.find(Array.isArray)).map(v => record(v.values) ? v.values : v)
}

function markOptOut(setData: Props['setData'], call: RecordData, contact?: RecordData) {
  const contactId = idOf(contact) || contactIdOf(call)
  const phone = phoneOf(contact) || phoneOf(call)
  if (!contactId && !phone) return
  const now = new Date().toISOString()
  setData((prev: any) => {
    const optOuts = array(prev?.optOuts)
    const exists = optOuts.some(v => (contactId && String(v.contactId) === contactId) || (phone && phoneOf(v) === phone))
    return {
      ...prev,
      optOuts: exists ? optOuts : [...optOuts, { id: contactId || phone, contactId, phone, name: nameFor(call, contact), campaignId: campaignOf(call), date: now, reason: 'Отметка оператора' }],
      contacts: array(prev?.contacts).map(c => (contactId && idOf(c) === contactId) || (phone && phoneOf(c) === phone) ?
        { ...c, optOut: true, optedOut: true, doNotCall: true, consent: 'revoked', optOutAt: c.optOutAt ?? now } : c)
    }
  })
}

function scopedData(data: any, campaignId: string) {
  const calls = array(data?.calls).filter(c => !campaignId || campaignOf(c) === campaignId).sort((a,b) => dateSort(b) - dateSort(a))
  const contacts = array(data?.contacts)
  const campaign = array(data?.campaigns).find(c => idOf(c) === campaignId)
  const targets = new Set<string>([
    ...calls.map(c => contactIdOf(c) || phoneOf(c)).filter(Boolean),
    ...contacts.filter(c => !campaignId || campaignOf(c) === campaignId || (Array.isArray(c.campaignIds) && c.campaignIds.includes(campaignId))).map(c => idOf(c) || phoneOf(c)).filter(Boolean),
    ...(Array.isArray(campaign?.contactIds) ? campaign.contactIds.map(String) : []),
    ...array(campaign?.contacts).map(c => idOf(c) || phoneOf(c)).filter(Boolean)
  ])
  const optOuts = new Map<string, RecordData>()
  const add = (opt: RecordData, key: string) => { if (key && !optOuts.has(key)) optOuts.set(key, opt) }
  for (const o of array(data?.optOuts)) {
    const key = contactIdOf(o) || idOf(o) || phoneOf(o)
    if (!campaignId || campaignOf(o) === campaignId || targets.has(key) || targets.has(phoneOf(o))) add(o, key)
  }
  for (const c of contacts.filter(optOutFlag)) {
    const key = idOf(c) || phoneOf(c)
    if (!campaignId || targets.has(key)) add(c, key)
  }
  for (const c of calls.filter(optOutFlag)) {
    const contact = contactFor(c, contacts)
    add({ name: nameFor(c, contact), phone: phoneOf(contact) || phoneOf(c), date: c.optOutAt ?? dateOf(c), reason: c.optOutReason ?? 'Отказ в разговоре' }, contactIdOf(c) || phoneOf(c) || idOf(c))
  }
  return { calls, contacts, campaign, targets, optOuts: [...optOuts.values()] }
}

export function Results(props: Props) {
  const { data, campaignId } = props
  const [view, setView] = useState<View>('funnel')
  const [notice, setNotice] = useState('')
  const [format, setFormat] = useState('auto')
  const tabId = useId()
  const { calls, contacts, campaign, targets, optOuts } = useMemo(() => scopedData(data, campaignId), [data, campaignId])
  const modeName = String(campaign?.extractionMode ?? campaign?.resultMode ?? campaign?.schemaMode ?? campaign?.resultCardinality ?? campaign?.cardinality ?? campaign?.schema?.cardinality ?? campaign?.schema?.mode ?? campaign?.extractionSchema?.mode ?? campaign?.mode ?? '').toLowerCase()
  const modesMany = ['1:n','1-many','1_to_many','many','table','list','rows','multi','one_to_many','one-to-many']
  const configuredMany = modesMany.includes(modeName) || campaign?.schema?.type === 'array' || campaign?.extractionSchema?.type === 'array'
  const groups = groupsFor(campaign)
  const group = groups.find(g => format === 'group:' + groupKey(g))
  const many = !!group || configuredMany || (!groups.length && !modeName && (format === 'many' || (format === 'auto' && calls.some(c => rowOutput(c, true).length > 1))))
  const rows: ResultRow[] = calls.flatMap(call => {
    const groupKeys = new Set(groups.map(groupKey))
    const ret = group ? rowsForGroup(call, group, groups.length === 1) : rowOutput(call, many).map(values => Object.fromEntries(Object.entries(values).filter(([key]) => !groupKeys.has(key)))).filter(values => Object.keys(values).length)
    return (many ? ret : ret.slice(0, 1)).map((values, i) => ({ call, contact: contactFor(call, contacts), values, key: idOf(call) + '-' + i }))
  })
  const fieldMap = new Map<string, Field>(fieldList(group ? { fields: group.fields } : campaign).map(f => [f.key, f]))
  for (const row of rows) for (const key of Object.keys(row.values)) if (!fieldMap.has(key)) fieldMap.set(key, { key, label: labels[key] ?? key })
  const fields = [...fieldMap.values()]
  const unique = (list: RecordData[]) => new Set(list.map(c => contactIdOf(c) || phoneOf(c) || idOf(c)).filter(Boolean)).size
  const attempted = calls.filter(c => !pendingStatuses.has(statusOf(c)))
  const answered = attempted.filter(c => answeredStatuses.has(statusOf(c)) || c.answered === true || !!c.answeredAt || rowOutput(c, true).length > 0 || rowOutput(c).length > 0)
  const structured = answered.filter(c => rowOutput(c).length > 0)
  const stages = [
    { label: 'Контакты в кампании', total: targets.size },
    { label: 'Была попытка звонка', total: unique(attempted) },
    { label: 'Ответили', total: unique(answered) },
    { label: 'Получены данные', total: unique(structured) },
  ]
  const base = Math.max(...stages.map(x => x.total), 1)
  const currentLabel = views.find(t => t.id === view)?.label

  const resultRows = () => rows.map(({ call, contact, values }) => ({
    callId: idOf(call), contact: nameFor(call, contact), phone: phoneOf(contact) || phoneOf(call),
    calledAt: dateOf(call) ?? null, status: call.status ?? call.outcome ?? '', values: Object.fromEntries(Object.entries(values).map(([k,v]) => [k, fieldValue(v)]))
  }))
  const exportRows = (format: 'csv' | 'json') => {
    const stem = 'results-' + (campaignId || 'all').replace(/[^a-z0-9_-]/gi, '_') + (group ? '-' + groupKey(group).replace(/[^a-z0-9_-]/gi, '_') : '')
    if (format === 'json') {
      download(stem + '.json', 'application/json;charset=utf-8', JSON.stringify({ campaignId: campaignId || null, cardinality: many ? '1:N' : '1:1', table: group ? groupKey(group) : null, fields, rows: resultRows() }, null, 2))
    } else {
      const header = ['ID звонка','Контакт','Телефон','Дата звонка','Статус', ...fields.map(f => f.label)]
      const body = resultRows().map(r => [r.callId, r.contact, r.phone, r.calledAt, r.status, ...cellsFor(fields, r.values)])
      download(stem + '.csv', 'text/csv;charset=utf-8', '\uFEFF' + [header, ...body].map(row => row.map(csvValue).join(',')).join('\r\n'))
    }
    setNotice('Скачивание ' + format.toUpperCase() + ' начато')
  }
  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const n = views.length
    const index = event.key === 'ArrowRight' ? (i + 1) % n : event.key === 'ArrowLeft' ? (i + n - 1) % n : event.key === 'Home' ? 0 : event.key === 'End' ? n - 1 : -1
    if (index < 0) return
    event.preventDefault()
    setView(views[index].id)
    document.getElementById(tabId + '-' + views[index].id)?.focus()
  }

  return <div className="outcomes">
    <div className="page-title"><div><h1>Результаты</h1><p className="muted">Сводка и данные по звонкам кампании.</p></div></div>
    <div className="tabs" role="tablist" aria-label="Результаты кампании">
      {views.map((viewItem, i) => <button key={viewItem.id} type="button" className={view === viewItem.id ? 'active' : ''} role="tab" id={tabId + '-' + viewItem.id} aria-selected={view === viewItem.id} aria-controls={tabId + '-panel'} tabIndex={view === viewItem.id ? 0 : -1} onClick={() => setView(viewItem.id)} onKeyDown={e => onTabKey(e, i)}>{viewItem.label}</button>)}
    </div>
    <section className="panel" role="tabpanel" id={tabId + '-panel'} aria-labelledby={tabId + '-' + view} tabIndex={0}>
      <h2>{currentLabel}</h2>
      {view === 'funnel' && <>
        <p className="muted">Считаем уникальные контакты. Повторные попытки не увеличивают воронку.</p>
        <ol className="grid">
          {stages.map(({ label, total }) => <li key={label}>
            <strong>{total}</strong> {label}{' '}
            <meter min={0} max={base} value={total} aria-label={label}>{total}</meter>{' '}
            {targets.size ? Math.round(total * 100 / targets.size) + '%' : '0%'}
          </li>)}
        </ol>
        <p className="muted">Попыток звонка: {attempted.length} · Отписок: {optOuts.length}</p>
        {(array(campaign?.funnel).length > 0 || Array.isArray(campaign?.stages)) && <details>
          <summary>Этапы кампании</summary>
          <ul>{(array(campaign?.funnel).length ? array(campaign?.funnel) : Array.isArray(campaign?.stages) ? campaign.stages : []).map((stage: any, i: number) => {
            const name = typeof stage === 'string' ? stage : titleOf(stage)
            if (!name) return null
            return <li key={idOf(stage) || i}>{name}: <strong>{unique(calls.filter(call => call.stage === name || call.stageId === stage?.id && !!stage?.id))}</strong></li>
          })}</ul>
        </details>}
      </>}
      {view === 'structured' && <>
        {(groups.length > 0 || (!modeName && !configuredMany)) && <label className="field" style={{ maxWidth: '18rem', marginBottom: '.75rem' }}><span>Формат просмотра</span>
          <select value={groups.length ? group ? format : 'single' : format.startsWith('group:') ? 'auto' : format} onChange={event => setFormat(event.target.value)}>
            {!groups.length && <option value="auto">Авто</option>}
            <option value="single">1:1 · по звонкам</option>
            {groups.length ? groups.map(g => <option key={groupKey(g)} value={'group:' + groupKey(g)}>1:N · {titleOf(g) || groupKey(g)}</option>) : <option value="many">1:N · по позициям</option>}
          </select>
        </label>}
        <p className="muted">Формат {many ? '1:N (несколько записей на звонок)' : '1:1 (одна запись на звонок)'}. Записей: {rows.length}.</p>
        {rows.length ? <div className="table-wrap" style={{ overflowX: 'auto' }}><table>
          <thead><tr><th scope="col">Контакт</th><th scope="col">Звонок</th>{fields.map(f => <th scope="col" key={f.key}>{f.label}</th>)}</tr></thead>
          <tbody>{rows.map(({ call, contact, values, key }) => <tr key={key}>
            <th scope="row">{nameFor(call, contact)}</th><td>{prettyDate(dateOf(call))}</td>
            {fields.map(f => <td key={f.key}>{display(fieldValue(values[f.key]))}</td>)}
          </tr>)}</tbody>
        </table></div> : <Empty>Структурированные данные пока не получены.</Empty>}
      </>}
      {view === 'optout' && (optOuts.length ? <div className="table-wrap" style={{ overflowX: 'auto' }}><table>
        <thead><tr><th scope="col">Контакт</th><th scope="col">Номер</th><th scope="col">Дата отписки</th><th scope="col">Причина</th></tr></thead>
        <tbody>{optOuts.map((o, i) => <tr key={idOf(o) || phoneOf(o) || i}><th scope="row">{titleOf(o) || 'Без имени'}</th><td>{display(phoneOf(o))}</td><td>{prettyDate(o.optOutAt ?? o.optedOutAt ?? dateOf(o))}</td><td>{display(o.reason ?? o.optOutReason)}</td></tr>)}</tbody>
      </table></div> : <Empty>В выбранной кампании нет отписок.</Empty>)}
      {view === 'exports' && <>
        <p className="muted">В файл войдут {rows.length} записей: {group ? titleOf(group) : many ? 'позиции 1:N' : 'данные звонков 1:1'}.</p>
        <div className="toolbar"><button type="button" onClick={() => exportRows('csv')} disabled={!rows.length}>Скачать CSV</button><button type="button" onClick={() => exportRows('json')} disabled={!rows.length}>Скачать JSON</button></div>
        <p role="status">{notice}</p>
      </>}
    </section>
  </div>
}

function InspectValue({ value, empty }: { value: any; empty: string }) {
  if (value === undefined || value === null || value === '' || (Array.isArray(value) && !value.length) || (record(value) && !Object.keys(value).length)) return <Empty>{empty}</Empty>
  if (typeof value !== 'object') return <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{display(value)}</p>
  return <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{JSON.stringify(value, null, 2)}</pre>
}
function Transcript({ value }: { value: any }) {
  const lines = Array.isArray(value) ? value : value?.messages ?? value?.turns
  if (Array.isArray(lines) && lines.length) return <ol className="grid">
    {lines.map((line, i) => {
      const speaker = line?.speaker ?? line?.role ?? line?.from
      const actor = ['agent','assistant','ai','bot'].includes(speaker) ? 'Агент' : ['user','customer','contact','human'].includes(speaker) ? 'Собеседник' : speaker
      return <li key={line?.id ?? i}><strong>{actor || 'Реплика'}</strong>{(line?.time ?? line?.at) !== undefined ? ' · ' + display(line.time ?? line.at) : ''}
        <p>{typeof line === 'string' ? line : display(line?.text ?? line?.content ?? line?.message ?? line?.utterance)}</p>
      </li>
    })}
  </ol>
  return <InspectValue value={value?.text ?? value} empty="Транскрипт для звонка отсутствует." />
}

function Evidence({ value }: { value: any }) {
  if (Array.isArray(value) && value.length && value.every(item => record(item) && (item.text || item.quote))) return <ol>
    {value.map((item, index) => <li key={item.id ?? index}>
      {item.field ? <strong>{display(labels[item.field] ?? item.field)} </strong> : null}
      {(item.at ?? item.timestamp) ? <time>{display(item.at ?? item.timestamp)} </time> : null}
      <q>{display(item.text ?? item.quote)}</q>
    </li>)}
  </ol>
  return <InspectValue value={value} empty="Цитат или иных подтверждений нет." />
}

export function CallLog(props: Props) {
  const { data, setData, campaignId } = props
  const [selectedId, setSelectedId] = useState('')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [notice, setNotice] = useState('')
  const { calls, contacts } = useMemo(() => scopedData(data, campaignId), [data, campaignId])
  const statuses = [...new Set(calls.map(statusOf).filter(Boolean))]
  const activeStatus = statuses.includes(status) ? status : ''
  const matches = calls.filter(call => {
    const contact = contactFor(call, contacts)
    return (!activeStatus || statusOf(call) === activeStatus) &&
      [idOf(call), nameFor(call, contact), phoneOf(contact) || phoneOf(call)].join(' ').toLowerCase().includes(query.trim().toLowerCase())
  })
  const selected = matches.find(c => idOf(c) === selectedId) ?? matches[0]
  const person = selected ? contactFor(selected, contacts) : undefined
  const alreadyOpted = !!selected && (optOutFlag(selected) || optOutFlag(person) || array(data?.optOuts).some(o =>
    (!!contactIdOf(selected) && contactIdOf(o) === contactIdOf(selected)) ||
    (!!(phoneOf(person) || phoneOf(selected)) && phoneOf(o) === (phoneOf(person) || phoneOf(selected)))))
  const canOptOut = !!selected && !!(contactIdOf(selected) || idOf(person) || phoneOf(person) || phoneOf(selected))
  const panelId = useId()

  return <div className="outcomes">
    <div className="page-title"><div><h1>Журнал звонков</h1><p className="muted">История попыток и детали каждого звонка.</p></div></div>
    <section className="panel">
      <div className="toolbar">
        <label className="field"><span>Поиск</span><input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Имя, номер или ID" /></label>
        <label className="field"><span>Статус</span><select value={activeStatus} onChange={e => setStatus(e.target.value)}>
          <option value="">Все статусы</option>{statuses.map(s => <option key={s} value={s}>{statusLabels[s] || s}</option>)}
        </select></label>
      </div>
      {matches.length ? <div className="table-wrap" style={{ overflowX: 'auto' }}><table>
        <thead><tr><th scope="col">Дата и время</th><th scope="col">Контакт</th><th scope="col">Номер</th><th scope="col">Статус</th><th scope="col">Подробности</th></tr></thead>
        <tbody>{matches.map(call => {
          const contact = contactFor(call, contacts)
          return <tr key={idOf(call)}><td>{prettyDate(dateOf(call))}</td><th scope="row">{nameFor(call, contact)}</th>
            <td>{display(phoneOf(contact) || phoneOf(call))}</td><td>{statusText(call)}</td>
            <td><button type="button" aria-controls={panelId} aria-pressed={call === selected} aria-label={'Детали звонка ' + nameFor(call, contact) + ', ' + prettyDate(dateOf(call))} onClick={() => { setSelectedId(idOf(call)); setNotice('') }}>{call === selected ? 'Открыт' : 'Открыть'}</button></td>
          </tr>
        })}</tbody>
      </table></div> : <Empty>Звонки по этому фильтру не найдены.</Empty>}
    </section>
    {selected && <section id={panelId} className="panel">
      <div className="toolbar"><div><h2>{nameFor(selected, person)}</h2><p className="muted">{prettyDate(dateOf(selected))} · {statusText(selected)} · {display(idOf(selected))}</p></div>
        {canOptOut && <button type="button" disabled={alreadyOpted} onClick={() => { markOptOut(setData, selected, person); setNotice('Контакт добавлен в список «Не звонить».') }}>{alreadyOpted ? 'Не звонить' : 'Добавить в «Не звонить»'}</button>}
      </div>
      {notice && <p role="status">{notice}</p>}
      <p className="muted">{selected.simulated ? 'Симуляция · ' : ''}{selected.duration != null ? 'Длительность: ' + selected.duration + ' сек. · ' : ''}{typeof selected.result === 'string' ? selected.result : ''}{selected.stage ? ' · Этап: ' + display(selected.stage) : ''}</p>
      <details open><summary>Транскрипт</summary><Transcript value={selected.transcript ?? selected.messages ?? selected.turns ?? selected.dialogue} /></details>
      <details open><summary>Извлечённые данные</summary><InspectValue value={rowOutput(selected)} empty="Из этого звонка не извлечено данных." /></details>
      <details><summary>Основания извлечения</summary><Evidence value={evidenceFor(selected)} /></details>
      <details><summary>Логи API</summary><InspectValue value={logsFor(selected, data)} empty="Нет записей вызовов API." /></details>
    </section>}
  </div>
}

