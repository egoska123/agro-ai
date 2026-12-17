import { useId, useMemo, useState } from 'react'
import { exportResults, type ExportFormat } from '../features/outcomes/model/export'
import { getFunnel, getResultTable, scopedData } from '../features/outcomes/model/selectors'
import type { Props, View } from '../features/outcomes/model/types'
import { ResultTabs, views } from '../features/outcomes/components/ResultTabs'
import { ExportsPanel, FunnelPanel, OptOutPanel, StructuredPanel } from '../features/outcomes/components/ResultPanels'

export function ResultsPage({ data, campaignId }: Props) {
  const [view, setView] = useState<View>('funnel')
  const [notice, setNotice] = useState('')
  const [format, setFormat] = useState('auto')
  const tabId = useId()
  const scope = useMemo(() => scopedData(data, campaignId), [data, campaignId])
  const table = useMemo(() => getResultTable(scope, format), [scope, format])
  const funnel = useMemo(() => getFunnel(scope), [scope])

  function download(format: ExportFormat) {
    exportResults(format, campaignId, table)
    setNotice('Скачивание ' + format.toUpperCase() + ' начато')
  }

  return <div className="outcomes">
    <div className="page-title"><div><h1>Результаты</h1><p className="muted">Сводка и данные по звонкам кампании.</p></div></div>
    <ResultTabs view={view} tabId={tabId} onChange={setView} />
    <section className="panel" role="tabpanel" id={tabId + '-panel'} aria-labelledby={tabId + '-' + view} tabIndex={0}>
      <h2>{views.find(t => t.id === view)?.label}</h2>
      {view === 'funnel' && <FunnelPanel {...funnel} />}
      {view === 'structured' && <StructuredPanel {...table} format={format} onFormatChange={setFormat} />}
      {view === 'optout' && <OptOutPanel optOuts={scope.optOuts} />}
      {view === 'exports' && <ExportsPanel {...table} notice={notice} onExport={download} />}
    </section>
  </div>
}

export default ResultsPage
