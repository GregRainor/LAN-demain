'use strict';
const {test}=require('node:test');const assert=require('node:assert/strict');
const {planAccessMigration}=require('./plan-access-migration');
const {makeLan}=require('./fixtures/lan');
test('explicit membership migration preserves all gameplay and legacy roles',()=>{
    const data=makeLan();delete data.lan.access;data.lan.roles={'g0-admin':'admin'};const before=structuredClone(data);
    const plan=planAccessMigration(data,{adminUid:'g0-admin',memberUids:['g0-player']});
    assert.deepEqual(data,before);
    assert.deepEqual(plan.changes,{'access/members/g0-admin':'admin','access/members/g0-player':'member'});
    assert.deepEqual(plan.excludedKnownUsers,['g0-other']);
    data.lan.access={members:{'g0-admin':'admin','g0-player':'member'}};
    assert.deepEqual(planAccessMigration(data,{adminUid:'g0-admin',memberUids:['g0-player']}).changes,{});
});
test('a repeated migration does not resurrect a removed user',()=>{
    const data=makeLan();data.lan.access={members:{'g0-admin':'admin','g0-player':'revoked'}};
    assert.deepEqual(planAccessMigration(data,{adminUid:'g0-admin',memberUids:['g0-player']}).changes,{});
});
test('no first-login bootstrap, implicit membership or missing administrator',()=>{
    assert.throws(()=>planAccessMigration(makeLan(),{}));
    assert.throws(()=>planAccessMigration(makeLan(),{adminUid:'g0-admin'}));
    const data=makeLan();data.lan.access={members:{'g0-admin':'revoked'}};
    assert.throws(()=>planAccessMigration(data,{adminUid:'g0-admin',memberUids:[]}),/administrator/);
});
