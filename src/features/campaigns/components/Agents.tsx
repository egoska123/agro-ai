import type { Dispatch, SetStateAction } from 'react'
import { arr, id, text, title } from '../model/campaign'
import type { Props, RecordRow } from '../model/campaign'
import { Avatar, avatarIsImage, Input, Lines } from './Fields'

interface CatalogProps { agents: RecordRow[]; campaigns: RecordRow[]; editAgent: (row?: RecordRow) => void; setAgentTest: (flag: boolean) => void; setData: Props['setData']; setNotice: (message: string) => void }
interface EditorProps { a: RecordRow; updateAgent: (row: RecordRow) => void; setAgent: Dispatch<SetStateAction<RecordRow | null>>; agentTest: boolean; setAgentTest: (flag:boolean) => void; setIssue: (error:string) => void; storeAgent: () => void }
export function AgentCatalog({agents, campaigns, editAgent, setAgentTest, setData, setNotice}: CatalogProps) { return <section className="panel" aria-label="Каталог AI-агентов"><div className="toolbar"><h2>AI-агенты</h2><button type="button" className="primary" onClick={()=>editAgent()}>Новый агент</button></div>
    {agents.length ? <div className="grid">{agents.map(a=><article className="panel" key={a.id}><h3><Avatar avatar={a.avatar} /> {title(a)}</h3><p>{a.role || a.position || 'Голосовой менеджер'} · {a.voice || 'Демо-голос'}</p><p>{a.description}</p><p>Кампаний: {campaigns.filter(c=>c.agentId===a.id).length} · {a.status==='archived'?'В архиве':'Доступен'}</p><div className="toolbar">
      <button type="button" onClick={()=>editAgent(a)}>Изменить</button><button type="button" onClick={()=>editAgent({...a,id:id(),name:title(a)+' (копия)',status:'active'})}>Дублировать</button><button type="button" onClick={()=>{editAgent(a);setAgentTest(true)}}>Тест</button>
      <button type="button" onClick={()=>{setData((old:RecordRow)=>({...old,agents:arr(old.agents).map(x=>x.id===a.id?{...x,status:x.status==='archived'?'active':'archived'}:x)}));setNotice(a.status==='archived'?'Агент доступен.':'Агент архивирован. В существующих кампаниях назначение сохранено.')}}>{a.status==='archived'?'Восстановить':'Архивировать'}</button>
    </div></article>)}</div>:<p>Создайте переиспользуемого виртуального сотрудника.</p>}</section>
}

export function AgentEditor({a, updateAgent, setAgent, agentTest, setAgentTest, setIssue, storeAgent}: EditorProps) { return <section className="panel" aria-label="Редактор AI-агента"><h2>{a.name || 'Новый агент'}</h2><Lines row={a} onChange={updateAgent} fields={[[ 'name','Имя агента' ],['role','Должность'],['description','Описание','area'],['style','Манера общения'],['instructions','Базовые инструкции','area'],['limits','Ограничения поведения','area']]} />
    <div className="grid"><Input label="Выбрать аватар"><select value={avatarIsImage(text(a.avatar))?'photo':a.avatar} onChange={e=>updateAgent({avatar:e.target.value})}><option>🌾</option><option>🎙️</option><option>👤</option><option>🤖</option>{avatarIsImage(text(a.avatar))&&<option value="photo">Загруженное фото</option>}</select></Input>
    <Input label="Загрузить фотографию"><input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{const f=e.target.files?.[0];if(!f)return;if(f.size>350_000 || !['image/png','image/jpeg','image/webp'].includes(f.type)){setIssue('Используйте PNG, JPEG или WebP до 350 КБ.');return}const reader=new FileReader();reader.onload=()=>setAgent(prev=>prev?.id===a.id?{...prev,avatar:String(reader.result)}:prev);reader.readAsDataURL(f)}} /></Input>
    <Input label="Голос"><select value={a.voice} onChange={e=>updateAgent({voice:e.target.value})}>{[...new Set(['Алина · демо','Максим · демо',a.voice].filter(Boolean))].map(v=><option key={v}>{v}</option>)}</select></Input>
    <Input label="Язык"><select value={a.language} onChange={e=>updateAgent({language:e.target.value})}><option value="ru-RU">Русский</option><option value="en-US">Английский</option></select></Input>
    <Input label="Темп речи"><input type="number" step=".1" min=".5" max="2" value={a.pace} onChange={e=>updateAgent({pace:e.target.value})} /></Input></div>
    <div className="toolbar"><button type="button" onClick={()=>setAgentTest(!agentTest)}>{agentTest?'Скрыть пример':'Тестовый диалог'}</button><button type="button" onClick={()=>{setAgent(null);setIssue('')}}>Отмена</button><button type="button" className="primary" onClick={storeAgent}>Сохранить агента</button></div>
    {agentTest&&<div className="panel"><strong>Текстовый пример, без звонка и синтеза</strong><p>{a.name||'Агент'}: {a.language==='en-US'?'Hello! Is now a good time to talk?':'Здравствуйте! Вам удобно сейчас говорить?'}</p><p>Тестовый контакт: {a.language==='en-US'?'Please call me back later.':'Перезвоните, пожалуйста, позже.'}</p></div>}
  </section>
}
