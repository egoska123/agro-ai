import { useId, useMemo, useState } from 'react'
import { CallDetails, CallList } from '../features/outcomes/components/CallLogPanels'
import { logsFor } from '../features/outcomes/model/records'
import { markOptOut, scopedData, selectCallLog } from '../features/outcomes/model/selectors'
import type { Props } from '../features/outcomes/model/types'

export function CallLogPage({ data, setData, campaignId }: Props) {
  const [selectedId, setSelectedId] = useState('')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [notice, setNotice] = useState('')
  const scope = useMemo(() => scopedData(data, campaignId), [data, campaignId])
  const { statuses, activeStatus, matches, selected, person, alreadyOpted, canOptOut } = selectCallLog(scope, data, status, query, selectedId)
  const panelId = useId()

  return <div className="outcomes">
    <div className="page-title"><div><h1>Журнал звонков</h1><p className="muted">История попыток и детали каждого звонка.</p></div></div>
    <CallList query={query} activeStatus={activeStatus} statuses={statuses} matches={matches} selected={selected}
      contacts={scope.contacts} panelId={panelId} onQuery={setQuery} onStatus={setStatus}
      onCall={id => { setSelectedId(id); setNotice('') }} />
    {selected && <CallDetails selected={selected} person={person} canOptOut={canOptOut} alreadyOpted={alreadyOpted}
      notice={notice} panelId={panelId} apiLogs={logsFor(selected, data)}
      onOptOut={() => { markOptOut(setData, selected, person); setNotice('Контакт добавлен в список «Не звонить».') }} />}
  </div>
}

export default CallLogPage
