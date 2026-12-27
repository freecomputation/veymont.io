"""Preserve Theographic's assertions as an attributed source index, not audited facts."""
import json,collections,hashlib,shutil
from pathlib import Path
root=Path(__file__).resolve().parents[1];src=root/'data-sources/theographic';out=root/'public/research/entities';out.mkdir(exist_ok=True)
books=json.loads((root/'public/scripture/index.json').read_text());osis='Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps Prov Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet 1John 2John 3John Jude Rev'.split()
verses={};inverse=collections.defaultdict(set);excluded=[]
for row in json.loads((src/'verses.json').read_text()):
 f=row['fields'];parts=f['osisRef'].split('.');bi=osis.index(parts[0]);c,v=map(int,parts[1:]);id=f'KJV.{bi+1:02}.{c:03}.{v:03}'
 verses[row['id']]={'id':id,'reference':f'{books[bi]["name"]} {c}:{v}','url':f'/scripture/{books[bi]["id"]}/{c}/{v}'}
 for field in ['people','event']:
  for entity in f.get(field,[]):inverse[entity].add(row['id'])
raw={};kinds={}
for file,kind in [('people.json','person'),('events.json','event'),('peopleGroups.json','group')]:
 for r in json.loads((src/file).read_text()):raw[r['id']]=r['fields'];kinds[r['id']]=kind
def title(id):return raw[id].get('name') or raw[id].get('title') or raw[id].get('groupName') or id
def brief(id):return {'id':'tg-'+id,'kind':kinds[id],'title':title(id),'url':f'/encyclopedia/{kinds[id]}/tg-{id}'}
relationships={'father':'Father','mother':'Mother','siblings':'Siblings','children':'Children','partners':'Partner / spouse','memberOf':'Group','members':'Members','participants':'Participants','timeline':'Associated events'}
catalog=[];shards=collections.defaultdict(dict);byverse=collections.defaultdict(list)
for id,f in raw.items():
 refs=sorted(set(f.get('verses',[]))|inverse[id],key=lambda x:verses.get(x,{}).get('id',''))
 r={**brief(id),'sourceId':id,'sourceStatus':f.get('status','not specified'),'properName':f.get('isProperName'),'alternativeNames':f.get('alsoCalled',''),'ambiguous':bool(f.get('ambiguous')),'references':[verses[x] for x in refs if x in verses],'relationships':[], 'source':'https://github.com/robertrouse/theographic-bible-metadata','classification':'Imported Reference Assertion','licence':'CC BY-SA 4.0','sourceDates':{k:str(f[k]) for k in ['birthYear','deathYear','startDate','duration'] if k in f}}
 for field,label in relationships.items():
  for target in f.get(field,[]):
   if target in raw:r['relationships'].append({'relation':label,**brief(target)})
   else:excluded.append({'source':id,'field':field,'target':target,'reason':'Target outside imported people, groups and events'})
 # Omit modern images, unverified coordinates, and external dictionary prose.
 summary={**brief(id),'properName':r['properName'],'ambiguous':r['ambiguous'],'referenceCount':len(r['references']),'sourceStatus':r['sourceStatus']}
 catalog.append(summary);shards[hashlib.sha256(('tg-'+id).encode()).hexdigest()[:2]]['tg-'+id]=r
 for v in r['references']:byverse[v['id']].append(summary)
for shard,rows in shards.items():(out/(shard+'.json')).write_text(json.dumps(rows,ensure_ascii=False,separators=(',',':'))+'\n')
(out/'catalogue.json').write_text(json.dumps(catalog,ensure_ascii=False,separators=(',',':'))+'\n')
for bi in range(1,67):
 rows={id:v for id,v in byverse.items() if id.startswith(f'KJV.{bi:02}.')};(out/f'verses-{bi:02}.json').write_text(json.dumps(rows,ensure_ascii=False,separators=(',',':'))+'\n')
(out/'manifest.json').write_text(json.dumps({'schema':'veymont.entities/1','date':'2026-09-14','counts':dict(collections.Counter(kinds.values())),'verseConnections':sum(len(x) for x in byverse.values()),'source':'https://github.com/robertrouse/theographic-bible-metadata','licence':'CC BY-SA 4.0','method':'Source assertions, aliases, duplicate-name identities and source work-in-progress statuses retained. Dates are the source chronological model, not Veymont historical facts. Only validated canonical KJV passage IDs are connected. Images, external dictionary prose and unverified coordinates omitted.'},indent=2)+'\n')
(out/'excluded-links.json').write_text(json.dumps(excluded,separators=(',',':'))+'\n');shutil.copyfile(src/'LICENSE',out/'LICENSE.txt')
print('Indexed',dict(collections.Counter(kinds.values())), 'with',sum(len(x) for x in byverse.values()),'source verse associations')
