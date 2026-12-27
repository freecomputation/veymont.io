"""Make stable paragraph readers from exact, rights-attested Gutenberg transcriptions."""
import json,re,hashlib,collections
from pathlib import Path
root=Path(__file__).resolve().parents[1];out=root/'public/research/library';out.mkdir(exist_ok=True)
rows=json.loads((root/'data-sources/library-acquired.json').read_text());catalog=[];byverse=collections.defaultdict(list)
books=json.loads((root/'public/scripture/index.json').read_text());booktexts=[json.loads((root/f'public/scripture/{b["id"]}.json').read_text()) for b in books]
abbr='Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps Prov Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet 1John 2John 3John Jude Rev'.split()
aliases={}
for i,b in enumerate(books):
 for name in [b['name'],abbr[i],re.sub(r'^(\d)',r'\1 ',abbr[i])]:aliases[name.lower()]=i
 if b['name'][0] in '123':aliases[['I','II','III'][int(b['name'][0])-1].lower()+b['name'][1:].lower()]=i
aliases.update({'psalm':18,'psalm.':18,'psa':18})
pattern=re.compile(r'\b('+ '|'.join(re.escape(x) for x in sorted(aliases,key=len,reverse=True))+r')\.?\s+([ivxlcdm]+|\d{1,3})\s*[:.]\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?',re.I)
def numeral(x):
 if x.isdigit():return int(x)
 vals={'i':1,'v':5,'x':10,'l':50,'c':100,'d':500,'m':1000};nums=[vals[c] for c in x.lower()]
 return sum(-n if i+1<len(nums) and n<nums[i+1] else n for i,n in enumerate(nums))

for row in rows:
 id='pg-'+row['id'];raw=(root/'data-sources/gutenberg'/(row['id']+'.txt')).read_bytes()
 if hashlib.sha256(raw).hexdigest()!=row['textSha256']:raise ValueError('Source checksum changed: '+id)
 text=raw.decode(row['encoding']);paragraphs=re.split(r'\n[ \t]*\n+',text.replace('\r\n','\n').replace('\r','\n'))
 # Retain source line breaks, licence and front/back matter. Never invent printed page numbers.
 paragraphs=[{'id':f'p-{i+1:05}','text':p} for i,p in enumerate(paragraphs) if p.strip()]
 record={**row,'id':id,'gutenbergId':row['id'],'paragraphs':len(paragraphs),'label':'Archived for Research','territories':['US'],'url':'/library/'+id,'edition':'Project Gutenberg transcription; source file SHA-256 '+row['textSha256'],'classification':'Primary-Source Attested'}
 refs=set()
 for para in paragraphs:
  for match in pattern.finditer(para['text']):
   bi=aliases[match[1].lower()];c=numeral(match[2]);a=int(match[3]);z=int(match[4] or match[3]);b=books[bi]
   if not(1<=c<=len(booktexts[bi]) and 1<=a<=z<=len(booktexts[bi][c-1])):continue
   for v in range(a,z+1):
    key=f'KJV.{bi+1:02}.{c:03}.{v:03}';refs.add(key)
    entry={'id':id,'title':record['title'],'author':record['author'],'paragraph':para['id'],'url':record['url']+'?paragraph='+para['id']+'#'+para['id'],'matchedReference':match[0],'classification':'Detected citation; verify in source'}
    if not any(x['id']==id and x['paragraph']==para['id'] for x in byverse[key]):byverse[key].append(entry)
 record['references']=sorted(refs);catalog.append(record)
 (out/(id+'.json')).write_text(json.dumps({'record':record,'paragraphs':paragraphs},ensure_ascii=False,separators=(',',':'))+'\n')
(out/'catalogue.json').write_text(json.dumps(catalog,ensure_ascii=False,separators=(',',':'))+'\n')
(out/'manifest.json').write_text(json.dumps({'schema':'veymont.library/1','works':len(catalog),'paragraphs':sum(x['paragraphs'] for x in catalog),'date':'2026-09-14','method':'Official Gutenberg RDF attests public domain in USA for each retained text. Hosted full texts are restricted to trusted US requests; catalogue metadata and source links are public. Source licence and line breaks retained. Paragraph anchors describe this fixed digital transcription, not printed page numbers. Inclusion does not imply endorsement.'},indent=2)+'\n')
print('Indexed',len(catalog),'works and',sum(x['paragraphs'] for x in catalog),'source paragraphs')

for bi in range(1,67):
 (out/f'citations-{bi:02}.json').write_text(json.dumps({id:rows for id,rows in byverse.items() if id.startswith(f'KJV.{bi:02}.')},ensure_ascii=False,separators=(',',':'))+'\n')
print('Detected',sum(len(x) for x in byverse.values()),'source citation links; candidates require source inspection')
