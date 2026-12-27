import {spawn} from 'node:child_process';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
// The supervised preview uses WebAssembly compilation because its sandbox does not support the native compiler stack probe.
// The supervised preview forwards Vite-style host flags. Keep Next's own server.
const args=process.argv.slice(2).filter(x=>x!=='--strictPort').map(x=>x==='--host'?'--hostname':x.startsWith('--host=')?'--hostname='+x.slice(7):x);
if(process.argv.includes('--strictPort')&&!args.some(x=>x==='--port'||x.startsWith('--port=')))throw new Error('A strict preview requires an explicit port.');
const child=spawn(process.execPath,[require.resolve('next/dist/bin/next'),'dev','--webpack',...args],{stdio:'inherit',env:{...process.env,...(process.argv.includes("--strictPort")?{NEXT_TEST_WASM:"1"}:{}),NEXT_DEV_WRANGLER_ENV:process.env.NEXT_DEV_WRANGLER_ENV||"local"}});
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>child.kill(signal));
child.on('exit',code=>process.exit(code??1));
