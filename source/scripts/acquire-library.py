"""Acquire a bounded historical collection using Gutenberg's supported catalogue/RDF feeds."""
import csv,io,json,re,urllib.request,hashlib,concurrent.futures
from pathlib import Path
from xml.etree import ElementTree as ET
ROOT=Path(__file__).resolve().parents[1]; SRC=ROOT/'data-sources/gutenberg';SRC.mkdir(parents=True,exist_ok=True)
allrows=list(csv.DictReader(io.StringIO((ROOT/'data-sources/gutenberg-catalog.csv').read_text(encoding='utf-8-sig'))))
authors=['Spurgeon,','Bunyan,','Meyer, F.','Murray, Andrew','Moody, Dwight','Torrey,','Watson, Richard','Edersheim','Henry, Matthew','Trench,','Scrivener,','Burgon,','Conybeare,','Howson,','Stalker,','Farrar,','Geikie,','Taylor, James Hudson','Carey, William','Brainerd,','Judson,','Livingstone,','Foxe,','Broadus,','Carroll,','Gill, John']
subjects=['Bible -- Dictionaries','Bible -- Commentaries','Bible.','Baptists','Church history','Missionaries','Theology']
def rank(r):return min([i for i,a in enumerate(authors) if a.lower() in r['Authors'].lower()]+[100+i for i,a in enumerate(subjects) if a.lower() in r['Subjects'].lower()]+[999])
rows=sorted([r for r in allrows if r['Type']=='Text' and r['Language']=='en' and rank(r)<999],key=lambda r:(rank(r),int(r['Text#'])))[:220]
ns={'d':'http://purl.org/dc/terms/','p':'http://www.gutenberg.org/2009/pgterms/','r':'http://www.w3.org/1999/02/22-rdf-syntax-ns#'}
def download(url,path):
 if path.exists():return path.read_bytes()
 req=urllib.request.Request(url,headers={'User-Agent':'Veymont research catalogue acquisition (https://veymont.io)'})
 with urllib.request.urlopen(req,timeout=35) as response:data=response.read(12_000_001)
 if len(data)>12_000_000:raise ValueError('Source exceeds bounded import size')
 path.write_bytes(data);return data
def acquire(row):
 id=row['Text#']
 try:
  rdf=download(f'https://www.gutenberg.org/ebooks/{id}.rdf',SRC/(id+'.rdf'));root=ET.fromstring(rdf);rights=root.find('.//d:rights',ns).text or ''
  if rights.strip()!='Public domain in the USA.':return {'id':id,'error':'Not declared public domain in USA: '+rights}
  files=[]
  for f in root.findall('.//p:file',ns):
   url=f.attrib.get('{'+ns['r']+'}about','');fmts=[x.text or '' for x in f.findall('.//r:value',ns)]
   if any(x.startswith('text/plain') for x in fmts) and not url.endswith('.zip'):files.append((0 if any('utf-8' in x for x in fmts) else 1,url, fmts))
  if not files:return {'id':id,'error':'No plain-text source'}
  _,url,fmts=sorted(files)[0];url=url.replace('http://','https://',1);raw=download(url,SRC/(id+'.txt'))
  encoding='utf-8-sig' if any('utf-8'in x for x in fmts) else 'iso-8859-1'
  try:text=raw.decode(encoding)
  except UnicodeDecodeError:encoding='utf-8-sig';text=raw.decode(encoding)
  if len(text)<3000:return {'id':id,'error':'Unexpectedly short source'}
  title=' '.join(row['Title'].split());author=row['Authors'];return {'id':id,'title':title,'author':author,'subjects':row['Subjects'].split('; '),'sourceUrl':url,'catalogueUrl':f'https://www.gutenberg.org/ebooks/{id}','rights':rights,'rdfSha256':hashlib.sha256(rdf).hexdigest(),'textSha256':hashlib.sha256(raw).hexdigest(),'bytes':len(raw),'encoding':encoding,'retrieved':'2026-09-14'}
 except Exception as e:return {'id':id,'error':str(e)}
records=[];errors=[]
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
 for i,r in enumerate(pool.map(acquire,rows)):
  if 'error'in r:errors.append(r)
  else:records.append(r)
  if (i+1)%10==0:
   (ROOT/'data-sources/library-acquired.json').write_text(json.dumps(records,ensure_ascii=False))
   (ROOT/'data-sources/library-acquisition-errors.json').write_text(json.dumps(errors,indent=2))
   print(json.dumps({'processed':i+1,'acquired':len(records),'errors':len(errors)}),flush=True)
out=ROOT/'data-sources/library-acquired.json';out.write_text(json.dumps(records,ensure_ascii=False))
(ROOT/'data-sources/library-acquisition-errors.json').write_text(json.dumps(errors,indent=2))
print(json.dumps({'complete':True,'acquired':len(records),'errors':errors}),flush=True)
