import {readdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
for(const f of readdirSync('tests').sort().filter(n=>n.endsWith('.mjs'))){
 const result=spawnSync(process.execPath,['tests/'+f],{stdio:'inherit',timeout:30000});
 if(result.status!==0)process.exitCode=1;
}
