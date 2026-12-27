// Disposable D1/R2 restoration rehearsal. Never reads or writes production.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {sealFactor,openFactor} from '../lib/school/mfa-crypto.ts';
const require=createRequire(import.meta.url),{Miniflare,convertV4MiniflareOptions}=await import(pathToFileURL(require.resolve('miniflare',{paths:[require.resolve('wrangler')]})).href);
const start=Date.now(),out=resolve('../backup-rehearsal');mkdirSync(out,{recursive:true});
const mf=new Miniflare(convertV4MiniflareOptions({modules:true,script:'export default {fetch(){return new Response("Disposable restore fixture");}}',compatibilityDate:'2026-09-11',d1Databases:['ORIGINAL','RESTORED'],r2Buckets:['SOURCE_FILES','RESTORED_FILES']}));
try{
 const source=await mf.getD1Database('ORIGINAL'),target=await mf.getD1Database('RESTORED'),sourceFiles=await mf.getR2Bucket('SOURCE_FILES'),targetFiles=await mf.getR2Bucket('RESTORED_FILES');
 const migrations=readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort();
 for(const db of [source,target])for(const file of migrations)for(const sql of readFileSync('drizzle/'+file,'utf8').replace(/^--.*$/gm,'').split(';').map(s=>s.trim()).filter(Boolean))await db.prepare(sql).run();
 const bytes=Buffer.from('Disposable archival object. Unicode: αβγ — Scripture notes.\n'),checksum=createHash('sha256').update(bytes).digest('hex'),key='fixture/source.txt',factorKey='2'.repeat(64),factor='JBSWY3DPEHPK3PXP';
 await source.prepare('INSERT INTO school_accounts(user_id,username,display_name,password_hash,recovery_hash,created_at) VALUES(?,?,?,?,?,?)').bind('fixture-user','fixture_user','Fixture Scholar','not-a-credential','not-a-recovery-code',start).run();
 await source.prepare('INSERT INTO school_staff_factors(user_id,secret,active,version) VALUES(?,?,1,1)').bind('fixture-user',sealFactor(factor,factorKey,'fixture-user',1)).run();
 await source.prepare('INSERT INTO research_desk(id,user_id,kind,title,body,created_at,updated_at) VALUES(?,?,?,?,?,?,?)').bind('fixture-note','fixture-user','note','Fixture private note','Private fixture only.',start,start).run();
 await source.prepare('INSERT INTO research_records(id,kind,slug,draft,author_id,updated_at) VALUES(?,?,?,?,?,?)').bind('fixture-source','work','fixture-source','{}','fixture-user',start).run();
 await source.prepare('INSERT INTO research_assets(id,record_id,object_key,name,mime,size,sha256,created_at) VALUES(?,?,?,?,?,?,?,?)').bind('fixture-asset','fixture-source',key,'source.txt','text/plain',bytes.length,checksum,start).run();
 await sourceFiles.put(key,bytes,{httpMetadata:{contentType:'text/plain'},customMetadata:{sha256:checksum}});
 const tables=['school_accounts','school_staff_factors','research_desk','research_records','research_assets'],backup={schema:'veymont.disposable-backup/1',migrations,tables:{},objects:[]};
 for(const table of tables)backup.tables[table]=(await source.prepare('SELECT * FROM '+table).all()).results;
 const object=await sourceFiles.get(key),objectBytes=Buffer.from(await object.arrayBuffer());writeFileSync(resolve(out,'object.bin'),objectBytes);backup.objects.push({key,bytes:objectBytes.length,sha256:checksum,httpMetadata:object.httpMetadata,customMetadata:object.customMetadata});
 writeFileSync(resolve(out,'fixture-backup.json'),JSON.stringify(backup,null,2));
 const restored=JSON.parse(readFileSync(resolve(out,'fixture-backup.json'),'utf8'));
 for(const table of tables)for(const row of restored.tables[table]){const columns=Object.keys(row);await target.prepare('INSERT INTO '+table+' ('+columns.map(c=>'"'+c+'"').join(',')+') VALUES('+columns.map(()=>'?').join(',')+')').bind(...Object.values(row)).run();}
 for(const item of restored.objects){const data=readFileSync(resolve(out,'object.bin'));assert.equal(createHash('sha256').update(data).digest('hex'),item.sha256);await targetFiles.put(item.key,data,{httpMetadata:item.httpMetadata,customMetadata:item.customMetadata});}
 for(const table of tables)assert.deepEqual((await target.prepare('SELECT * FROM '+table).all()).results,backup.tables[table]);
 assert.equal(openFactor((await target.prepare('SELECT secret FROM school_staff_factors').first()).secret,factorKey,'fixture-user',1),factor);
 const asset=await target.prepare('SELECT * FROM research_assets').first(),restoredObject=await targetFiles.get(asset.object_key);assert.equal(createHash('sha256').update(Buffer.from(await restoredObject.arrayBuffer())).digest('hex'),asset.sha256);assert.equal(restoredObject.httpMetadata.contentType,asset.mime);
 assert.equal((await target.prepare('PRAGMA foreign_key_check').all()).results.length,0);
 const evidence={scope:'disposable fixtures only; no production restore',migrations:migrations.length,tables:tables.length,rows:tables.reduce((n,t)=>n+backup.tables[t].length,0),objects:restored.objects.length,objectSha256:checksum,encryptedFactorRestored:true,foreignKeyViolations:0,elapsedMilliseconds:Date.now()-start};writeFileSync(resolve(out,'evidence.json'),JSON.stringify(evidence,null,2));console.log(JSON.stringify(evidence));
}finally{await mf.dispose();}
