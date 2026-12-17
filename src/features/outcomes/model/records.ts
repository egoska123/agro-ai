import type { Field, RecordData } from './types'

export const array = (value: any): RecordData[] => Array.isArray(value) ? value.filter(v => v && typeof v === 'object') : []
export const record = (value: any): value is RecordData => !!value && typeof value === 'object' && !Array.isArray(value)
export const asText = (value: any): string => {
  if (value === '' || value === null || value === undefined) return ''
  return typeof value === 'object' ? JSON.stringify(value) : typeof value === 'boolean' ? value ? 'Да' : 'Нет' : String(value)
}
export const display = (value: any) => asText(value) || '—'
export const idOf = (item?: RecordData) => String(item?.id ?? item?.contactId ?? item?.callId ?? '')
export const campaignOf = (call: RecordData) => String(call.campaignId ?? call.campaign_id ?? call.campaign?.id ?? '')
export const contactIdOf = (call: RecordData) => String(call.contactId ?? call.contact_id ?? call.contact?.id ?? '')
export const dateOf = (call: RecordData) => call.startedAt ?? call.createdAt ?? call.timestamp ?? call.date ?? call.at
export const dateSort = (call: RecordData) => new Date(dateOf(call) ?? 0).getTime() || 0
export const prettyDate = (value: any) => {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? display(value) : date.toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' })
}
export const titleOf = (item?: RecordData) => asText(item?.name ?? item?.label ?? item?.title ?? item?.fullName ?? item?.company)
export const phoneOf = (item?: RecordData) => asText(item?.phone ?? item?.phoneNumber ?? item?.number ?? item?.to)
export const contactFor = (call: RecordData, contacts: RecordData[]) => contacts.find(c => idOf(c) === contactIdOf(call) && !!idOf(c)) ?? call.contact
export const nameFor = (call: RecordData, contact?: RecordData) => titleOf(contact) || asText(call.contactName ?? call.name) || phoneOf(contact) || phoneOf(call) || 'Без имени'
export const statusOf = (call: RecordData) => String(call.status ?? call.outcome ?? call.resultStatus ?? '').toLowerCase().replace(/[\s-]+/g, '_')
export const statusLabels: Record<string, string> = {
  completed: 'Завершён', success: 'Завершён', done: 'Завершён', answered: 'Ответил', connected: 'Ответил',
  no_answer: 'Нет ответа', unanswered: 'Нет ответа', busy: 'Занято', voicemail: 'Автоответчик', failed: 'Ошибка', error: 'Ошибка',
  in_progress: 'В процессе', ringing: 'Идёт набор', queued: 'В очереди', pending: 'В очереди', scheduled: 'Запланирован',
  opt_out: 'Не звонить', opted_out: 'Не звонить', dnc: 'Не звонить', skipped: 'Пропущен', declined: 'Отказ', cancelled: 'Отменён'
}
export const statusText = (call: RecordData) => statusLabels[statusOf(call)] || display(call.status ?? call.outcome)
const optedStatuses = new Set(['opt_out','opted_out','do_not_call','dnc','optout'])
export const pendingStatuses = new Set(['queued','pending','scheduled','draft','skipped','cancelled','canceled'])
export const answeredStatuses = new Set(['completed','done','success','answered','connected','opted_out','opt_out','declined','successful'])
export const extraction = (call: RecordData): any => call.extraction ?? call.structuredResult ?? call.structured ?? call.extracted ?? call.results ?? call.extractedData ?? call.fields ?? call.result
export const rowOutput = (call: RecordData, many = false): RecordData[] => {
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
export const labels: Record<string, string> = { product: 'Продукт', volume: 'Объём', unit: 'Ед. изм.', delivery: 'Срок поставки', item_id: 'ID позиции' }

export const fieldList = (campaign?: RecordData): Field[] => {
  const schema = campaign?.schema?.schema ?? campaign?.extractionSchema ?? campaign?.resultSchema ?? campaign?.schema
  const fields = campaign?.fields ?? schema?.fields ?? schema?.items?.fields ?? schema?.items?.properties ?? schema?.properties ?? (Array.isArray(schema) ? schema : null)
  if (Array.isArray(fields)) return fields.flatMap(f => {
    const key = typeof f === 'string' ? f : f?.key ?? f?.name ?? f?.id
    return key ? [{ key: String(key), label: String(f?.label ?? f?.title ?? f?.name ?? labels[key] ?? key) }] : []
  })
  if (record(fields)) return Object.entries(fields).map(([key,f]) => ({ key, label: String(f?.label ?? f?.title ?? key) }))
  return []
}
export const optOutFlag = (item?: RecordData) => !!item && (
  item.optedOut === true || item.optOut === true || item.doNotCall === true || item.dnc === true || item.consent === 'revoked' ||
  optedStatuses.has(statusOf(item)) || !!(item.optOutAt ?? item.optedOutAt)
)
export const evidenceFor = (call: RecordData) => call.evidence ?? extraction(call)?.evidence ?? call.extractionEvidence
export const logsFor = (call: RecordData, data: any) => call.apiLogs ?? call.apiCalls ?? call.toolCalls ?? call.toolLogs ?? call.logs ??
  array(data?.apiLogs).filter(log => String(log.callId ?? log.call_id ?? '') === idOf(call))
export const fieldValue = (x: any) => record(x) && 'value' in x ? x.value : x
