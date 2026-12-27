import {createRequire} from 'node:module';
import {readFileSync,writeFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
const require=createRequire(import.meta.url);
const sharp=require(require.resolve('sharp',{paths:[require.resolve('next')]}));
const source='public/brand/scholar-knight.png',raw=readFileSync(source),variants=[];
for(const width of [480,768,1024]){
 const path='public/brand/scholar-knight-'+width+'.webp';
 await sharp(raw).resize({width,withoutEnlargement:true}).webp({quality:82,effort:6}).toFile(path);
 const size=statSync(path).size;if(size>(width===480?350000:700000))throw new Error('Knight image exceeds delivery budget');
 variants.push({path,width,bytes:size});
}
writeFileSync('public/brand/knight-provenance.json',JSON.stringify({original:source,sha256:createHash('sha256').update(raw).digest('hex'),method:'Resize without cropping; WebP quality 82. Original retained unchanged.',variants},null,2)+'\n');
console.log(JSON.stringify(variants));
