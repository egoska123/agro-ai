import type { getResultTable } from './selectors'
import { asText, dateOf, fieldValue, idOf, nameFor, phoneOf } from './records'
import type { Field, RecordData } from './types'

export type ExportFormat = 'csv' | 'json'

const cellsFor = (fields: Field[], vals: RecordData) => fields.map(field => vals[field.key])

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

export function exportResults(format: ExportFormat, campaignId: string, { group, many, fields, rows }: ReturnType<typeof getResultTable>) {
  const resultRows = () => rows.map(({ call, contact, values }) => ({
    callId: idOf(call), contact: nameFor(call, contact), phone: phoneOf(contact) || phoneOf(call),
    calledAt: dateOf(call) ?? null, status: call.status ?? call.outcome ?? '', values: Object.fromEntries(Object.entries(values).map(([k,v]) => [k, fieldValue(v)]))
  }))
  if (format === 'csv' || format === 'json') {
    const stem = 'results-' + (campaignId || 'all').replace(/[^a-z0-9_-]/gi, '_') + (group ? '-' + String(group.key ?? group.id ?? group.name ?? '').replace(/[^a-z0-9_-]/gi, '_') : '')
    if (format === 'json') {
      download(stem + '.json', 'application/json;charset=utf-8', JSON.stringify({ campaignId: campaignId || null, cardinality: many ? '1:N' : '1:1', table: group ? String(group.key ?? group.id ?? group.name ?? '') : null, fields, rows: resultRows() }, null, 2))
    } else {
      const header = ['ID звонка','Контакт','Телефон','Дата звонка','Статус', ...fields.map(f => f.label)]
      const body = resultRows().map(r => [r.callId, r.contact, r.phone, r.calledAt, r.status, ...cellsFor(fields, r.values)])
      download(stem + '.csv', 'text/csv;charset=utf-8', '\uFEFF' + [header, ...body].map(row => row.map(csvValue).join(',')).join('\r\n'))
    }
  }
}
