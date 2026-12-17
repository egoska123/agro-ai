import test from 'node:test';
import assert from 'node:assert/strict';
import {csvRows,normalizePhone,importPreview} from '../src/features/telephony/model/csv.ts';
import {eligible,mayCall,campaignAudience,demoCall,enqueue,simulateCall,scheduleCallback,withdrawConsent} from '../src/features/telephony/model/queue.ts';
import {seed} from '../src/shared/model/demoSeed.ts';
test('parses quoted CSV, semicolons and CRLF',()=>assert.deepEqual(csvRows('Name;Phone;Consent\r\n"Firm; A";"+12025550123";yes'),[['Name','Phone','Consent'],['Firm; A','+12025550123','yes']]));
test('accepts explicit international numbers and normalizes RU domestic',()=>{assert.equal(normalizePhone('+1 (202) 555-0123'),'+12025550123');assert.equal(normalizePhone('89991234567'),'+79991234567');assert.equal(normalizePhone('ABCD'),null);});
test('only explicit consent makes a contact eligible; opt-out wins across campaigns',()=>{const r=importPreview([['A','+12025550101','yes'],['B','+12025550102',''],['C','+12025550103','yes'],['D','+12025550101','yes']],{name:0,phone:1,consent:2},seed.contacts,'other');assert.equal(r.filter(x=>x.phone&&!x.duplicate&&eligible(x)).length,1);assert.equal(r[2].optOut,true);assert.equal(r[3].duplicate,true);});
test('simulation preserves structured row and transcript evidence',()=>{const x=demoCall(seed.contacts[0],'agro');assert.equal(x.simulated,true);assert.equal(x.extracted.volume,14);assert.equal(x.evidence[0].at,'00:12');assert.ok(x.items[0].item_id);});

test('selected reusable contacts are scoped by campaign and a phone opt-out blocks all records',()=>{const cloned={...seed.contacts[0],id:'clone',consent:'revoked'};const db=[...seed.contacts,cloned];assert.deepEqual(campaignAudience(db,{id:'next',contactIds:['a']}).map(c=>c.id),['a']);assert.equal(mayCall(db[0],db),false);});

test('enqueues only once, then refuses a revoked or early scheduled call',()=>{let d=enqueue(seed,'agro');assert.equal(enqueue(d,'agro').queue.length,1);const id=d.queue[0].id;assert.equal(simulateCall(withdrawConsent(d,'a'),'agro',id).calls.length,0);d=scheduleCallback(d,'agro','a',10000,'Контекст',0);assert.equal(simulateCall(d,'agro',d.queue[1].id,9999).calls.length,0);assert.equal(simulateCall(d,'agro',id).calls.length,1);});
