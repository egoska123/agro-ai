import type { KeyboardEvent } from 'react'
import type { View } from '../model/types'

export const views: { id: View; label: string }[] = [
  { id: 'funnel', label: 'Воронка' }, { id: 'structured', label: 'Структурированные данные' },
  { id: 'optout', label: 'Отписки' }, { id: 'exports', label: 'Экспорт' }
]

export function ResultTabs({ view, tabId, onChange }: { view: View; tabId: string; onChange: (view: View) => void }) {
  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const n = views.length
    const index = event.key === 'ArrowRight' ? (i + 1) % n : event.key === 'ArrowLeft' ? (i + n - 1) % n : event.key === 'Home' ? 0 : event.key === 'End' ? n - 1 : -1
    if (index < 0) return
    event.preventDefault()
    onChange(views[index].id)
    document.getElementById(tabId + '-' + views[index].id)?.focus()
  }
  return <div className="tabs" role="tablist" aria-label="Результаты кампании">
      {views.map((viewItem, i) => <button key={viewItem.id} type="button" className={view === viewItem.id ? 'active' : ''} role="tab" id={tabId + '-' + viewItem.id} aria-selected={view === viewItem.id} aria-controls={tabId + '-panel'} tabIndex={view === viewItem.id ? 0 : -1} onClick={() => onChange(viewItem.id)} onKeyDown={e => onTabKey(e, i)}>{viewItem.label}</button>)}
    </div>
}
