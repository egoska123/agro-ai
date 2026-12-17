import type { Field, Props, RecordData, ResultRow } from './types'
import { answeredStatuses, array, campaignOf, contactFor, contactIdOf, dateOf, dateSort, extraction, fieldList, idOf, labels, nameFor, optOutFlag, pendingStatuses, phoneOf, record, rowOutput, statusOf, titleOf } from './records'

const groupsFor = (campaign?: RecordData) => array(campaign?.groups ?? campaign?.schema?.groups ?? campaign?.extractionSchema?.groups)
export const groupKey = (group: RecordData) => String(group.key ?? group.id ?? group.name ?? '')
function rowsForGroup(call: RecordData, group: RecordData, onlyGroup: boolean) {
  const key = groupKey(group)
  const value = extraction(call)
  const candidates = [value?.[key], value?.data?.[key], value?.values?.[key], value?.groups?.[key], call.groups?.[key], call[key], onlyGroup && call.simulated ? call.items : undefined]
  return array(candidates.find(Array.isArray)).map(v => record(v.values) ? v.values : v)
}

export function markOptOut(setData: Props['setData'], call: RecordData, contact?: RecordData) {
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

export function scopedData(data: any, campaignId: string) {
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

type Scope = ReturnType<typeof scopedData>

export function getResultTable({ campaign, calls, contacts }: Scope, format: string) {
  const modeName = String(campaign?.extractionMode ?? campaign?.resultMode ?? campaign?.schemaMode ?? campaign?.resultCardinality ?? campaign?.cardinality ?? campaign?.schema?.cardinality ?? campaign?.schema?.mode ?? campaign?.extractionSchema?.mode ?? campaign?.mode ?? '').toLowerCase()
  const modesMany = ['1:n','1-many','1_to_many','many','table','list','rows','multi','one_to_many','one-to-many']
  const configuredMany = modesMany.includes(modeName) || campaign?.schema?.type === 'array' || campaign?.extractionSchema?.type === 'array'
  const groups = groupsFor(campaign)
  const group = groups.find(g => format === 'group:' + groupKey(g))
  const many = !!group || configuredMany || (!groups.length && !modeName && (format === 'many' || (format === 'auto' && calls.some(c => rowOutput(c, true).length > 1))))
  const groupKeys = new Set(groups.map(groupKey))
  const rows: ResultRow[] = calls.flatMap(call => {
    const ret = group ? rowsForGroup(call, group, groups.length === 1) : rowOutput(call, many).map(values => Object.fromEntries(Object.entries(values).filter(([key]) => !groupKeys.has(key)))).filter(values => Object.keys(values).length)
    return (many ? ret : ret.slice(0, 1)).map((values, i) => ({ call, contact: contactFor(call, contacts), values, key: idOf(call) + '-' + i }))
  })
  const fieldMap = new Map<string, Field>(fieldList(group ? { fields: group.fields } : campaign).map(f => [f.key, f]))
  for (const row of rows) for (const key of Object.keys(row.values)) if (!fieldMap.has(key)) fieldMap.set(key, { key, label: labels[key] ?? key })
  const fields = [...fieldMap.values()]
  return { modeName, configuredMany, groups, group, many, rows, fields }
}

export function getFunnel({ campaign, calls, targets, optOuts }: Scope) {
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
  const configuredStages = array(campaign?.funnel).length ? array(campaign?.funnel) : Array.isArray(campaign?.stages) ? campaign.stages : []
  const campaignStages = configuredStages.flatMap((stage: string | RecordData, index: number) => {
    const name = typeof stage === 'string' ? stage : titleOf(stage)
    if (!name) return []
    const stageId = typeof stage === 'string' ? undefined : stage.id
    return [{ key: typeof stage !== 'string' ? idOf(stage) || index : index, name, total: unique(calls.filter(call => call.stage === name || !!stageId && call.stageId === stageId)) }]
  })
  return { stages, base, targets: targets.size, attempts: attempted.length, optOuts: optOuts.length, campaignStages, showCampaignStages: array(campaign?.funnel).length > 0 || Array.isArray(campaign?.stages) }
}

export function selectCallLog({ calls, contacts }: Scope, data: any, status: string, query: string, selectedId: string) {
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
  return { statuses, activeStatus, matches, selected, person, alreadyOpted, canOptOut }
}
