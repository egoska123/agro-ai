export type RecordData = Record<string, any>
export type Props = { data: any; setData: any; campaignId: string; setCampaignId: (id: string) => void }
export type Field = { key: string; label: string }
export type ResultRow = { call: RecordData; contact?: RecordData; values: RecordData; key: string }
export type View = 'funnel' | 'structured' | 'optout' | 'exports'
