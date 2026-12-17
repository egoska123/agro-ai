import { arr, text } from './campaign'
import type { RecordRow } from './campaign'
export function contactAllowed(c: RecordRow) { return c.consent==='granted' && !(c.blocked || c.doNotCall || c.dnc || c.optOut || c.status === 'blocked' || c.status === 'opt_out') }
export function normalizePhone(raw: unknown) {
  const clean = text(raw).trim(); const digits = clean.replace(/\D/g,'')
  if (/^\+?[\d\s().\-]+$/.test(clean)) {
    if (clean.startsWith('+') && /^[1-9]\d{6,14}$/.test(digits)) return '+' + digits
    if (/^[78]\d{10}$/.test(digits)) return '+7' + digits.slice(1)
    if (/^9\d{9}$/.test(digits)) return '+7' + digits
  }
  return ''
}
export function parseCsv(src: string) {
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
export function resolveAudience(data: RecordRow, editing: RecordRow | null) {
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
  return { bases, allContacts, allowedById, audience, blockedPhones }
}
