import type {Consent,Contact} from '../../../shared/model/types';
export type ColumnMap={name:number;phone:number;consent:number};
export interface ImportRow {key:number;phone:string|null;name:string;duplicate:boolean;consent:Consent;optOut:boolean}
export function csvRows(s:string):string[][] {
  const clean=s.replace(/^\uFEFF/,''); let rows:string[][]=[], row:string[]=[], field='', quoted=false;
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
export function normalizePhone(s:string){let n=String(s).trim().replace(/[\s()-]/g,'');if(/^8[0-9]{10}$/.test(n))n='+7'+n.slice(1);return /^\+[1-9]\d{7,14}$/.test(n)?n:null;}
export function importPreview(rows:string[][], cols:ColumnMap, contacts:Contact[], campaignId:string):ImportRow[] {
  const seen=new Set(contacts.filter(c=>c.campaignId===campaignId).map(c=>c.phone));const blocked=new Set(contacts.filter(c=>c.optOut||c.consent==='revoked').map(c=>c.phone));
  return rows.map((row,i)=>{const phone=normalizePhone(row[cols.phone]??'');const duplicate=!!phone&&seen.has(phone);if(phone)seen.add(phone);const allow=cols.consent<0?'':String(row[cols.consent]??'').trim().toLowerCase();
    const consent=(phone !== null && blocked.has(phone))||['revoked','opt-out','отказ'].includes(allow)?'revoked':['granted','yes','да'].includes(allow)?'granted':'unknown';
    return {key:i,phone,name:row[cols.name]||'Контакт',duplicate,consent,optOut:consent==='revoked'};
  });
}
