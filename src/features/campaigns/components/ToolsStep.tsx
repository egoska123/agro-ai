import { blankTool, safeEndpoint } from '../model/campaign'
import { Input, Lines, ListEditor } from './Fields'
import type { StepProps } from './wizardTypes'

export function ToolsStep({c, update, setIssue, restPreview, setRestPreview}: StepProps) {
  return <>
        <p>Здесь сохраняется только конфигурация. Не вводите ключи, пароли, заголовки со значениями или личные данные. Реальные REST-запросы из демо не отправляются.</p>
        <ListEditor rows={c.tools} onChange={tools=>update({tools})} label="REST-инструмент" add={blankTool}>{(t,mod)=><>
          <Lines row={t} onChange={mod} fields={[[ 'name','Название инструмента' ],['description','Описание для AI'],['url','HTTPS-адрес без параметров','url','https://example.com/v1/items'],['queryKeys','Имена query-параметров'],['headerKeys','Имена заголовков, без значений'],['inputs','Входные параметры и типы','area'],['bodyFields','Структура тела запроса','area'],['response','Схема ответа','area'],['mapping','Сопоставление полей','area'],['when','Условия вызова'],['onError','Что делать при ошибке']]} />
          <div className="grid"><Input label="HTTP-метод"><select value={t.method} onChange={e=>mod({method:e.target.value,operation:e.target.value==='GET'?'read':'write'})}>{['GET','POST','PUT','PATCH','DELETE'].map(m=><option key={m}>{m}</option>)}</select></Input>
          <Input label="Тип операции"><select value={t.operation} onChange={e=>mod({operation:e.target.value})}><option value="read">Чтение</option><option value="write">Запись</option></select></Input>
          <Input label="Авторизация (только тип)"><select value={t.auth} onChange={e=>mod({auth:e.target.value})}><option value="none">Не нужна</option><option value="bearer">Bearer · сервер</option><option value="api-key">API key · сервер</option><option value="basic">Basic · сервер</option></select></Input></div>
          <button type="button" onClick={()=>{if(!safeEndpoint(t.url)){setIssue('Для предпросмотра введите HTTPS-адрес без секретов или query.');return}setIssue('');setRestPreview(t.id)}}>Предпросмотр запроса</button>
          {restPreview===t.id&&<pre>{JSON.stringify({mode:'Предпросмотр: запрос не отправлен',method:t.method,url:t.url,queryKeys:t.queryKeys,headers:t.headerKeys,operation:t.operation,timeoutMs:3000,response:'Нет сетевого ответа'},null,2)}</pre>}
        </>}</ListEditor>
  </>
}
