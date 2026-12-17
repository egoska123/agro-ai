import { contactFor, dateOf, display, evidenceFor, idOf, labels, nameFor, phoneOf, prettyDate, record, rowOutput, statusLabels, statusText } from '../model/records'
import type { RecordData } from '../model/types'
import { Empty } from './Empty'

export function CallList({ query, activeStatus, statuses, matches, selected, contacts, panelId, onQuery, onStatus, onCall }: {
  query: string; activeStatus: string; statuses: string[]; matches: RecordData[];
  selected?: RecordData; contacts: RecordData[]; panelId: string;
  onQuery: (query: string) => void; onStatus: (status: string) => void; onCall: (id: string) => void
}) {
  return <section className="panel">
      <div className="toolbar">
        <label className="field"><span>Поиск</span><input type="search" value={query} onChange={e => onQuery(e.target.value)} placeholder="Имя, номер или ID" /></label>
        <label className="field"><span>Статус</span><select value={activeStatus} onChange={e => onStatus(e.target.value)}>
          <option value="">Все статусы</option>{statuses.map(s => <option key={s} value={s}>{statusLabels[s] || s}</option>)}
        </select></label>
      </div>
      {matches.length ? <div className="table-wrap" style={{ overflowX: 'auto' }}><table>
        <thead><tr><th scope="col">Дата и время</th><th scope="col">Контакт</th><th scope="col">Номер</th><th scope="col">Статус</th><th scope="col">Подробности</th></tr></thead>
        <tbody>{matches.map(call => {
          const contact = contactFor(call, contacts)
          return <tr key={idOf(call)}><td>{prettyDate(dateOf(call))}</td><th scope="row">{nameFor(call, contact)}</th>
            <td>{display(phoneOf(contact) || phoneOf(call))}</td><td>{statusText(call)}</td>
            <td><button type="button" aria-controls={panelId} aria-pressed={call === selected} aria-label={'Детали звонка ' + nameFor(call, contact) + ', ' + prettyDate(dateOf(call))} onClick={() => onCall(idOf(call))}>{call === selected ? 'Открыт' : 'Открыть'}</button></td>
          </tr>
        })}</tbody>
      </table></div> : <Empty>Звонки по этому фильтру не найдены.</Empty>}
    </section>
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

export function CallDetails({ selected, person, canOptOut, alreadyOpted, notice, panelId, apiLogs, onOptOut }: {
  selected: RecordData; person?: RecordData; canOptOut: boolean; alreadyOpted: boolean;
  notice: string; panelId: string; apiLogs: unknown; onOptOut: () => void
}) {
  return <section id={panelId} className="panel">
      <div className="toolbar"><div><h2>{nameFor(selected, person)}</h2><p className="muted">{prettyDate(dateOf(selected))} · {statusText(selected)} · {display(idOf(selected))}</p></div>
        {canOptOut && <button type="button" disabled={alreadyOpted} onClick={onOptOut}>{alreadyOpted ? 'Не звонить' : 'Добавить в «Не звонить»'}</button>}
      </div>
      {notice && <p role="status">{notice}</p>}
      <p className="muted">{selected.simulated ? 'Симуляция · ' : ''}{selected.duration != null ? 'Длительность: ' + selected.duration + ' сек. · ' : ''}{typeof selected.result === 'string' ? selected.result : ''}{selected.stage ? ' · Этап: ' + display(selected.stage) : ''}</p>
      <details open><summary>Транскрипт</summary><Transcript value={selected.transcript ?? selected.messages ?? selected.turns ?? selected.dialogue} /></details>
      <details open><summary>Извлечённые данные</summary><InspectValue value={rowOutput(selected)} empty="Из этого звонка не извлечено данных." /></details>
      <details><summary>Основания извлечения</summary><Evidence value={evidenceFor(selected)} /></details>
      <details><summary>Логи API</summary><InspectValue value={apiLogs} empty="Нет записей вызовов API." /></details>
    </section>
}
