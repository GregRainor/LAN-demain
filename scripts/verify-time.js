'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');const time=require('../time');
test('France, US East and West wall clocks identify exact instants',()=>{
    assert.equal(time.fromWall('2026-09-05','18:00','Europe/Paris').toISOString(),'2026-09-05T16:00:00.000Z');
    assert.equal(time.fromWall('2026-09-05','18:00','America/New_York').toISOString(),'2026-09-05T22:00:00.000Z');
    assert.equal(time.fromWall('2026-09-05','18:00','America/Los_Angeles').toISOString(),'2026-09-06T01:00:00.000Z');
});
test('nonexistent DST wall clocks fail visibly and overlaps have an explicit policy',()=>{
    assert.throws(()=>time.fromWall('2026-03-29','02:30','Europe/Paris'),/existe pas/);
    assert.throws(()=>time.fromWall('2026-03-08','02:30','America/New_York'),/existe pas/);
    assert.equal(time.fromWall('2026-11-01','01:30','America/New_York').toISOString(),'2026-11-01T05:30:00.000Z');
    assert.equal(time.fromWall('2026-11-01','01:30','America/New_York','later').toISOString(),'2026-11-01T06:30:00.000Z');
    assert.throws(()=>time.fromWall('2026-02-30','18:00','UTC'),/invalide/);
});
test('multi-day links and ICS preserve the same zone-independent schedule',()=>{
    const context=vm.createContext({Date,Intl,URL,Math,Map,Set,console});vm.runInContext(fs.readFileSync('time.js','utf8')+'\n'+fs.readFileSync('core.js','utf8')+'\nthis.cal={buildLanCalendarEvent,buildLanCalendarLinks,buildLanIcs,currentDayKey};',context);
    const settings={lanDate:'2026-10-31',lanEndDate:'2026-11-02',lanStartTime:'18:00',lanTimeZone:'America/New_York',lanName:'Night crew'};
    const event=context.cal.buildLanCalendarEvent(settings),links=context.cal.buildLanCalendarLinks(settings),ics=context.cal.buildLanIcs(settings);
    assert.equal(event.start.toISOString(),'2026-10-31T22:00:00.000Z');assert.equal(event.end.toISOString(),'2026-11-03T05:00:00.000Z');
    assert(ics.includes('DTSTART:20261031T220000Z'));assert(ics.includes('DTEND:20261103T050000Z'));
    assert.equal(new URL(links.google).searchParams.get('dates'),'20261031T220000Z/20261103T050000Z');
    assert.equal(context.cal.currentDayKey(new Date('2026-09-06T03:00Z'),'America/New_York'),'2026-09-05');
    assert.equal(context.cal.currentDayKey(new Date('2026-09-06T03:00Z'),'Europe/Paris'),'2026-09-05');
});
