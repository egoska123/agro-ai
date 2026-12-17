import type { ReactNode } from 'react'
import { blankField, kinds } from '../model/campaign'
import type { RecordRow } from '../model/campaign'

export const avatarIsImage = (value: string) => value.startsWith('data:image/')
export function Avatar({ avatar }: { avatar?: string }) { return avatar && avatarIsImage(avatar) ? <img src={avatar} alt="" width={28} height={28} style={{ borderRadius: '50%', objectFit: 'cover' }} /> : <span aria-hidden="true">{avatar || '🎙️'}</span> }
export function Input({ label, children }: { label: string; children: ReactNode }) { return <label className="field"><span>{label}</span>{children}</label> }
export function Scroller({ children }: { children: ReactNode }) { return <div className="table-scroll">{children}</div> }
export function change(rows: RecordRow[], index: number, patch: RecordRow) { return rows.map((row, i) => i === index ? { ...row, ...patch } : row) }
export function remove(rows: RecordRow[], index: number) { return rows.filter((_, i) => i !== index) }
export function move(rows: RecordRow[], i: number, offset: number) { const j = i + offset; if (j < 0 || j >= rows.length) return rows; const next = [...rows]; [next[i], next[j]] = [next[j], next[i]]; return next }
export function Lines({ row, onChange, fields }: { row: RecordRow; onChange: (p: RecordRow) => void; fields: string[][] }) {
  return <div className="grid">{fields.map(([key,label,mode = 'text', hint]) => <Input key={key} label={label}>{mode === 'area' ? <textarea placeholder={hint} value={row[key] ?? ''} onChange={(e) => onChange({ [key]: e.target.value })} /> : <input type={mode} placeholder={hint} value={row[key] ?? ''} onChange={(e) => onChange({ [key]: mode === 'number' && e.target.value !== '' ? +e.target.value : e.target.value })} />}</Input>)}</div>
}
export function ListEditor({ rows, label, add, onChange, order, children }: { rows: RecordRow[]; label: string; add: () => RecordRow; onChange: (rows: RecordRow[]) => void; order?: boolean; children: (row: RecordRow, modify: (p: RecordRow) => void, index: number) => ReactNode }) {
  return <div>{rows.map((row, i) => <fieldset className="panel" key={row.id || i} style={{marginBlock:'0.75rem', minWidth:0}}>
    <legend>{row.name || label + ' ' + (i + 1)}</legend>
    {children(row, (p) => onChange(change(rows,i,p)),i)}
    <div className="toolbar" style={{marginTop:'0.55rem'}}>
      {order && <><button type="button" disabled={!i} aria-label={'Поднять: ' + (row.name || label)} onClick={() => onChange(move(rows,i,-1))}>↑</button><button type="button" disabled={i === rows.length - 1} aria-label={'Опустить: ' + (row.name || label)} onClick={() => onChange(move(rows,i,1))}>↓</button></>}
      <button type="button" onClick={() => onChange(remove(rows,i))}>Удалить: {row.name || label.toLowerCase()}</button>
    </div>
  </fieldset>)}<button type="button" onClick={() => onChange([...rows,add()])}>Добавить: {label.toLowerCase()}</button></div>
}
export function Fields({ rows, onChange }: { rows: RecordRow[]; onChange: (r: RecordRow[]) => void }) {
  return <ListEditor rows={rows} label="Поле" add={blankField} onChange={onChange}>{(row, update) => <>
    <Lines row={row} onChange={update} fields={[[ 'name','Название поля' ],['key','Ключ поля','text','например, product_name'],['description','Как извлечь поле','area'],['unit','Единица измерения']]} />
    <div className="grid"><Input label="Тип"><select value={row.type || 'string'} onChange={(e) => update({type:e.target.value})}>{kinds.map((k) => <option key={k}>{k}</option>)}</select></Input>
    <Input label="Обязательное поле"><input type="checkbox" checked={!!row.required} onChange={(e) => update({required:e.target.checked})} /></Input>
    {row.type === 'enum' && <Input label="Допустимые значения через запятую"><input value={Array.isArray(row.options) ? row.options.join(', ') : row.options || ''} onChange={(e) => update({options:e.target.value})} /></Input>}</div>
  </>}</ListEditor>
}
