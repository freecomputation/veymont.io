"""Retain scan-linked OCR from identified historical witnesses, with source hashes."""
import urllib.request,urllib.parse,json,hashlib,concurrent.futures,re
from pathlib import Path
from xml.etree import ElementTree as ET
root=Path(__file__).resolve().parents[1];src=root/'data-sources/facsimiles';src.mkdir(exist_ok=True);out=root/'public/research/facsimiles';out.mkdir(exist_ok=True)
items=[('kjv-1611','bim_early-english-books-1475-1640_the-holy-bible-conteyni_bible-english_1611_0','1611 KJV: historical scan witness'),('kjv-1769','bim_eighteenth-century_the-holy-bible-containi_bible-english-authori_1769','1769 KJV: historical scan witness'),('bible-wordbook-1884','thebiblewordbook00wriguoft','The Bible Word-Book (1884)')]
def download(url,p):
 if p.exists():return p.read_bytes()
 data=urllib.request.urlopen(url,timeout=60).read();p.write_bytes(data);return data
def acquire(item):
 id,archive,title=item;mraw=download('https://archive.org/metadata/'+archive,src/(id+'-metadata.json'));m=json.loads(mraw);meta=m['metadata'];year=str(meta.get('date',''))[:4];assert year.isdigit() and int(year)<1931
 f=next(x for x in m['files'] if x['name'].endswith('_djvu.xml'));url='https://archive.org/download/'+archive+'/'+urllib.parse.quote(f['name']);raw=download(url,src/(id+'.xml'))
 pages=[]
 for i,obj in enumerate(ET.fromstring(raw).iter('OBJECT')):
  text='\n'.join(' '.join(''.join(w.itertext()) for w in line.findall('WORD')) for line in obj.iter('LINE'))
  pages.append({'id':'leaf-'+str(i).zfill(4),'leaf':i,'text':text,'sourceUrl':'https://archive.org/details/'+archive+'/page/n'+str(i)+'/mode/1up','imageUrl':'https://archive.org/download/'+archive+'/page/n'+str(i)+'.jpg'})
 record={'id':id,'archiveId':archive,'title':title,'catalogueTitle':meta['title'],'date':year,'author':meta.get('creator') or 'Authorized Version','publisher':meta.get('publisher','Not specified in source metadata'),'source':'https://archive.org/details/'+archive,'ocrUrl':url,'ocrSha256':hashlib.sha256(raw).hexdigest(),'metadataSha256':hashlib.sha256(mraw).hexdigest(),'pageCount':len(pages),'territories':['US'],'url':'/collections/'+id,'method':'Uncorrected source OCR is paired with original scan-image links. OCR glyph errors are not historically attested edition variants. Scan image numbers are digital locators, not printed page numbers. Publication date follows the provider catalogue; exact impression and copy features require title-page inspection.','rights':'Historical work published before 1931; original publication is in the U.S. public domain. This imported OCR payload is served only to trusted U.S. requests. Modern editorial additions are not imported.'}
 (out/(id+'.json')).write_text(json.dumps({'record':record,'pages':pages},ensure_ascii=False,separators=(',',':'))+'\n');print(id,len(pages),'pages',flush=True);return record
records=[]
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
 for r in pool.map(acquire,items):records.append(r);(out/'catalogue.json').write_text(json.dumps(records,ensure_ascii=False,separators=(',',':'))+'\n')
