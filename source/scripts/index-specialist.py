"""Build attributed, inspectable morphology and atlas shards from retained sources."""
import json,re,hashlib,collections,shutil
from pathlib import Path
from xml.etree import ElementTree as ET
ROOT=Path(__file__).resolve().parents[1]
SRC=ROOT/'data-sources'; OUT=ROOT/'public/research'
books=json.loads((ROOT/'public/scripture/index.json').read_text())
osis='Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps Prov Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet 1John 2John 3John Jude Rev'.split()
book_by_osis=dict(zip(osis,books)); canonical={}
for i,b in enumerate(books):
 for c,chapter in enumerate(json.loads((ROOT/f'public/scripture/{b["id"]}.json').read_text())):
  for v,text in enumerate(chapter):canonical[f'{osis[i]}.{c+1}.{v+1}']={'id':f'KJV.{i+1:02}.{c+1:03}.{v+1:03}','reference':f'{b["name"]} {c+1}:{v+1}','url':f'/scripture/{b["id"]}/{c+1}/{v+1}'}
def write(path,data):
 p=OUT/path;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')
ns={'o':'http://www.bibletechnologies.net/2003/OSIS/namespace','m':'http://www.APTBibleTools.com/namespace'}
mapping=collections.defaultdict(list);partial_segments=collections.defaultdict(set)
for v in ET.parse(SRC/'oshb/VerseMap.xml').findall('.//m:verse',ns):
 base,_,segment=v.attrib['wlc'].partition('!');mapping[base].append((v.attrib['kjv'],v.attrib['type']))
 if segment:partial_segments[base].add(segment)
for ref,segments in partial_segments.items():
 if len(segments)==1 and not any(target.split('!')[0]==ref for target,_ in mapping[ref]):mapping[ref].append((ref,'partial: same-numbered remainder of source verse'))

postings=collections.defaultdict(list); morphology_counts=collections.Counter(); source_tokens=collections.Counter(); anomalies=[]; source_verses={}; mapped=collections.defaultdict(list)
def add_row(book,row):
 source_verses.setdefault(book,{})[row['sourceRef']]=row
 for target,kind in row['mapping']:
  if target.split('!')[0] in canonical:mapped[canonical[target.split('!')[0]]['id']].append([book,row['sourceRef'],kind])
  else:anomalies.append({'source':row['sourceRef'],'target':target,'reason':'No numbered KJV verse; source-only material retained.'})
 for n,t in enumerate(row['tokens']):
  source_tokens[row['dataset']]+=1
  for analysis in t['analyses']:
   morphology_counts[analysis['morph']]+=1
  for lemma in set(t['lemmas']):postings[lemma].append([book,row['sourceRef'],n])
for f in sorted((SRC/'oshb').glob('*.xml')):
 if f.stem=='VerseMap':continue
 for v in ET.parse(f).findall('.//o:verse',ns):
  ref=v.attrib['osisID'];terms=[];variants=[]
  for w in v.findall('o:w',ns):
   raw=w.attrib.get('lemma','');terms.append({'id':w.attrib.get('id',''),'text':''.join(w.itertext()),'raw':raw,'lemmas':['H'+x for x in re.findall(r'(?<!\d)(\d+)',raw)],'analyses':[{'morph':w.attrib.get('morph',''),'aux':[]} ]})
  for n in v.findall('o:note',ns):
   for w in n.findall('.//o:w',ns):variants.append({'text':''.join(w.itertext()),'lemma':w.attrib.get('lemma',''),'morph':w.attrib.get('morph',''),'type':n.attrib.get('type','note')})
  add_row(book_by_osis[f.stem]['id'],{'sourceRef':ref,'dataset':'OSHB','mapping':mapping.get(ref,[(ref,'same numbering')]),'tokens':terms,'variants':variants})
# Online Bible transliteration is retained as source text; a reversible letter display is supplied.
greek_letters=dict(zip('abgdezhqiklmnjoprstufcywv','αβγδεζηθικλμνξοπρστυφχψως'))
gbooks='MT MR LU JOH AC RO 1CO 2CO GA EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JO 2JO 3JO JUDE RE'.split()
for i,code in enumerate(gbooks):
 text=(SRC/f'tr/{code}.UTR').read_text();parts=re.split(r'(?m)^(\d+:\d+)\s+',text)
 for j in range(1,len(parts),2):
  cv,body=parts[j:j+2];raw_body=body;ref=osis[i+39]+'.'+cv.replace(':','.');terms=[];end=0
  spellings=[]
  def variant_spellings(match):
   spellings.append({'type':'source alternative spellings','text':match[0]});return match[2]+' '
  body=re.sub(r'\|\s*([A-Za-z]+)\s*\|\s*([A-Za-z]+)\s*\|',variant_spellings,body)
  # A repeated numeric analysis without another word is an alternative analysis of that word.
  pattern=re.compile(r'(?:(?P<word>[A-Za-z]+)\s+)?(?P<nums>\d+(?:\s+\d+)*)\s+\{(?P<morph>[^}]+)\}')
  for m in pattern.finditer(body):
   residue=body[end:m.start()].strip();end=m.end()
   if residue:anomalies.append({'source':ref,'reason':'Unparsed source characters retained in raw source','text':residue})
   nums=m['nums'].split();analysis={'morph':m['morph'],'aux':nums[1:]}
   if m['word']:
    raw=m['word'];terms.append({'id':f'{code}.{cv}.{len(terms)+1}','text':''.join(greek_letters.get(c,c) for c in raw),'raw':raw,'lemmas':['G'+nums[0]],'analyses':[analysis]})
   elif terms:
    terms[-1]['analyses'].append(analysis)
    if 'G'+nums[0] not in terms[-1]['lemmas']:terms[-1]['lemmas'].append('G'+nums[0])
   else:raise ValueError('Unattached Greek analysis: '+ref)
  if body[end:].strip():anomalies.append({'source':ref,'reason':'Unparsed trailing source text','text':body[end:].strip()})
  add_row(books[i+39]['id'],{'sourceRef':ref,'dataset':'Robinson TR','mapping':[(ref,'same numbering')],'tokens':terms,'variants':spellings,'rawSource':raw_body})
for b,rows in source_verses.items():write(Path('morphology/books')/(b+'.json'),rows)
shutil.rmtree(OUT/'morphology/lemmas',ignore_errors=True)
lemma_shards=collections.defaultdict(dict)
for lemma,rows in postings.items():lemma_shards[lemma[0]+str(int(lemma[1:])//100)][lemma]=rows
for shard,rows in lemma_shards.items():write(Path('morphology/lemmas')/(shard+'.json'),rows)
write(Path('morphology/verse-map.json'),mapped)
write(Path('morphology/frequencies.json'),{k:len(v) for k,v in postings.items()})
write(Path('morphology/codes.json'),morphology_counts)
write(Path('morphology/anomalies.json'),anomalies)
write(Path('morphology/unmapped.json'),[v for v in canonical.values() if v['id'] not in mapped])
manifest={'schema':'veymont.morphology/1','imported':'2026-09-14','books':len(source_verses),'sourceVerses':sum(map(len,source_verses.values())),'sourceTokens':dict(source_tokens),'indexedLemmas':len(postings),'mappedKJVVerses':len(mapped),'anomalies':len(anomalies),'sources':[{'name':'Open Scriptures Hebrew Bible','url':'https://github.com/openscriptures/morphhb','licence':'CC BY 4.0; WLC text public domain'},{'name':'Maurice A. Robinson, Textus Receptus','url':'https://github.com/byztxt/greektext-textus-receptus','licence':'Public domain; copy freely'}],'method':'Source verse boundaries and alternative analyses retained. Greek source-token counts include textual alternatives and source apparatus remains inspectable. OSHB VerseMap used for KJV passage association. Partial boundaries show the whole source verse and are not word alignment. Greek display converts Online Bible letter codes without adding accents or punctuation. Frequencies count source tokens, not KJV English words.'}
write(Path('morphology/manifest.json'),manifest)
# Atlas retains every competing identification, source score and KJV-only passage membership.
places=[];byverse=collections.defaultdict(list)
for line in (SRC/'atlas-ancient.jsonl').read_text().splitlines():
 if not line.strip():continue
 a=json.loads(line);refs=[v['osis'] for v in a.get('verses',[]) if 'kjv' in v.get('translations',[]) and v['osis'] in canonical]
 if not refs:continue
 identifications=[]
 for i,ident in enumerate(a.get('identifications',[])):
  options=[]
  for res in ident.get('resolutions',[]):
   point=res.get('lonlat','').split(',')
   if len(point)==2:
    lon,lat=map(float,point)
    if -180<=lon<=180 and -90<=lat<=90:options.append({'longitude':lon,'latitude':lat,'description':re.sub('<[^>]+>','',res.get('description','')),'pointType':res.get('lonlat_type',''),'modernId':res.get('modern_basis_id','')})
  score=ident.get('score',{});identifications.append({'description':re.sub('<[^>]+>','',ident.get('description','Unknown location')),'score':score.get('time_total'),'votes':score.get('vote_count'),'tags':ident.get('tags',{}),'sources':ident.get('sources',[]),'options':options,'types':ident.get('types',[])})
 row={'id':a['id'],'name':a['friendly_id'].replace('_',' '),'slug':a['url_slug'],'types':a.get('types',[]),'references':[canonical[r] for r in refs],'identifications':identifications,'source':'https://www.openbible.info/geo/ancient/'+a['id']+'/'+a['url_slug']}
 places.append(row)
 for ref in refs:byverse[canonical[ref]['id']].append(row['id'])
write(Path('atlas/places.json'),places);write(Path('atlas/verse-map.json'),byverse)
write(Path('atlas/sources.json'),[json.loads(x) for x in (SRC/'atlas-sources.jsonl').read_text().splitlines() if x.strip()])
write(Path('atlas/land.json'),json.loads((SRC/'natural-earth-land.geojson').read_text()))
write(Path('atlas/manifest.json'),{'schema':'veymont.atlas/1','places':len(places),'identifications':sum(len(p['identifications']) for p in places),'coordinateCandidates':sum(len(i['options']) for p in places for i in p['identifications']),'mappedVerses':len(byverse),'source':'https://github.com/openbibleinfo/Bible-Geocoding-Data','licence':'CC BY 4.0','baseMap':'Natural Earth 1:110m land, public domain','method':'Only records with a KJV passage association. All source identification alternatives retained; numeric scores are source estimates, not Veymont certainty. Representative points are not settlement boundaries. No images or OSM geometry imported.'})
print(json.dumps({'morphology':manifest,'atlasPlaces':len(places),'atlasVerseLinks':len(byverse)},indent=2))
