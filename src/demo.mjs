export const stages=['Новый','Нужна проверка','Готов к сделке','Отказ'];
export const seed={campaigns:[{id:'agro',name:'Агрозакупки',status:'Черновик',agentId:'anna',description:'Синтетическая демонстрация',stages}],agents:[{id:'anna',name:'Анна',role:'Менеджер по закупкам',voice:'Демо',status:'Активен'}],contacts:[{id:'a',campaignId:'agro',name:'КФХ Рассвет (демо)',phone:'+12025550101',consent:'granted',status:'Готов'},{id:'b',campaignId:'agro',name:'ООО Поле (демо)',phone:'+12025550102',consent:'unknown',status:'Нет согласия'},{id:'c',campaignId:'agro',name:'КФХ Луг (демо)',phone:'+12025550103',consent:'revoked',status:'Отказ',optOut:true}],calls:[],connections:[],queue:[]};
export function csvRows(s) {
  const clean=s.replace(/^\uFEFF/,''); let rows=[], row=[], field='', quoted=false;
  const header=clean.split(/\r?\n/,1)[0].replace(/"[^"]*"/g,'');
  const delim=header.split(';').length>header.split(',').length?';':',';
  for(let i=0;i<clean.length;i++){const c=clean[i];
    if(c==='"'){if(quoted && clean[i+1]==='"'){field+='"';i++;}else if(quoted||field===''){quoted=!quoted;}else field+=c;}
    else if(!quoted&&c===delim){row.push(field);field='';}
    else if(!quoted&&(c==='\n'||c==='\r')){if(c==='\r'&&clean[i+1]==='\n')i++;row.push(field);if(row.some(Boolean))rows.push(row);row=[];field='';}
    else field+=c;
  }
  if(quoted)throw Error('Незакрытые кавычки в CSV');
  row.push(field);if(row.some(Boolean))rows.push(row);return rows;
}
export function normalizePhone(s){let n=String(s).trim().replace(/[\s()-]/g,'');if(/^8[0-9]{10}$/.test(n))n='+7'+n.slice(1);return /^\+[1-9]\d{7,14}$/.test(n)?n:null;}
export function eligible(row){return row.consent==='granted'&&!row.optOut;}
export function mayCall(row,contacts){return eligible(row)&&!contacts.some(c=>c.phone===row.phone&&(c.optOut||c.consent==='revoked'));}
export function campaignAudience(contacts,campaign){const ids=Array.isArray(campaign?.contactIds)?new Set(campaign.contactIds):null;return contacts.filter(c=>ids?ids.has(c.id):c.campaignId===campaign?.id);}
export function importPreview(rows, cols, contacts, campaignId) {
  const seen=new Set(contacts.filter(c=>c.campaignId===campaignId).map(c=>c.phone));const blocked=new Set(contacts.filter(c=>c.optOut||c.consent==='revoked').map(c=>c.phone));
  return rows.map((row,i)=>{const phone=normalizePhone(row[cols.phone]??'');const duplicate=!!phone&&seen.has(phone);if(phone)seen.add(phone);const allow=cols.consent<0?'':String(row[cols.consent]??'').trim().toLowerCase();
    const consent=blocked.has(phone)||['revoked','opt-out','отказ'].includes(allow)?'revoked':['granted','yes','да'].includes(allow)?'granted':'unknown';
    return {key:i,phone,name:row[cols.name]||'Контакт',duplicate,consent,optOut:consent==='revoked'};
  });
}
export function demoCall(contact,campaignId) {
 const text='Не сорок, а четырнадцать тонн карбамида к 10 февраля.';
 const transcript=[{at:'00:08',role:'Агент',text:'Какой объём и к какому сроку вам нужен?'},{at:'00:12',role:'Собеседник',text}];
 return {id:crypto.randomUUID(),campaignId,contactId:contact.id,contactName:contact.name,contact:contact.name,phone:contact.phone,startedAt:new Date().toISOString(),duration:18,status:'completed',result:'Потребность подтверждена',stage:'Нужна проверка',transcript,evidence:[{at:'00:12',text}],extracted:{product:'Карбамид',volume:14,unit:'т',delivery:'К 10 февраля'},items:[{item_id:crypto.randomUUID(),product:'Карбамид',volume:14,unit:'т',delivery:'К 10 февраля'}],apiLogs:[],simulated:true};
}
