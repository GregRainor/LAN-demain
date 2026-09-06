'use strict';
const {spawnSync}=require('node:child_process');
const tests=['verify-commands.js','verify-commerce.js','verify-lifecycle.js','run-g1-tests.js','run-g1-render-tests.js','run-g1-command-tests.js','run-g1-cycle-tests.js'];
for(const file of tests) { console.log('G1 : '+file); const result=spawnSync(process.execPath,['scripts/'+file],{stdio:'inherit',env:process.env,windowsHide:true});if(result.status!==0)process.exit(result.status||1); }
