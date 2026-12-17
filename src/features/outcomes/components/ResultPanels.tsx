import { dateOf, display, fieldValue, idOf, nameFor, phoneOf, prettyDate, titleOf } from '../model/records'
import { groupKey, type getFunnel, type getResultTable } from '../model/selectors'
import type { RecordData } from '../model/types'
import type { ExportFormat } from '../model/export'
import { Empty } from './Empty'

export function FunnelPanel({ stages, base, targets, attempts, optOuts, campaignStages, showCampaignStages }: ReturnType<typeof getFunnel>) {
  return <>
    <p className="muted">Считаем уникальные контакты. Повторные попытки не увеличивают воронку.</p>
    <ol className="grid">
      {stages.map(({ label, total }) => <li key={label}>
        <strong>{total}</strong> {label}{' '}
        <meter min={0} max={base} value={total} aria-label={label}>{total}</meter>{' '}
        {targets ? Math.round(total * 100 / targets) + '%' : '0%'}
      </li>)}
    </ol>
    <p className="muted">Попыток звонка: {attempts} · Отписок: {optOuts}</p>
    {showCampaignStages && <details>
      <summary>Этапы кампании</summary>
      <ul>{campaignStages.map(stage => <li key={stage.key}>{stage.name}: <strong>{stage.total}</strong></li>)}</ul>
    </details>}
  </>
}

export function StructuredPanel({ groups, group, modeName, configuredMany, many, rows, fields, format, onFormatChange }: ReturnType<typeof getResultTable> & { format: string; onFormatChange: (format: string) => void }) {
  return <>
        {(groups.length > 0 || (!modeName && !configuredMany)) && <label className="field" style={{ maxWidth: '18rem', marginBottom: '.75rem' }}><span>Формат просмотра</span>
          <select value={groups.length ? group ? format : 'single' : format.startsWith('group:') ? 'auto' : format} onChange={event => onFormatChange(event.target.value)}>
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
      </>
}

export function OptOutPanel({ optOuts }: { optOuts: RecordData[] }) {
  return optOuts.length ? <div className="table-wrap" style={{ overflowX: 'auto' }}><table>
        <thead><tr><th scope="col">Контакт</th><th scope="col">Номер</th><th scope="col">Дата отписки</th><th scope="col">Причина</th></tr></thead>
        <tbody>{optOuts.map((o, i) => <tr key={idOf(o) || phoneOf(o) || i}><th scope="row">{titleOf(o) || 'Без имени'}</th><td>{display(phoneOf(o))}</td><td>{prettyDate(o.optOutAt ?? o.optedOutAt ?? dateOf(o))}</td><td>{display(o.reason ?? o.optOutReason)}</td></tr>)}</tbody>
      </table></div> : <Empty>В выбранной кампании нет отписок.</Empty>
}

export function ExportsPanel({ group, many, rows, notice, onExport }: Pick<ReturnType<typeof getResultTable>, 'group' | 'many' | 'rows'> & { notice: string; onExport: (format: ExportFormat) => void }) {
  return <>
        <p className="muted">В файл войдут {rows.length} записей: {group ? titleOf(group) : many ? 'позиции 1:N' : 'данные звонков 1:1'}.</p>
        <div className="toolbar"><button type="button" onClick={() => onExport('csv')} disabled={!rows.length}>Скачать CSV</button><button type="button" onClick={() => onExport('json')} disabled={!rows.length}>Скачать JSON</button></div>
        <p role="status">{notice}</p>
      </>
}
