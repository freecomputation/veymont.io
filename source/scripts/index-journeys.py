"""Narrative itineraries, with each named stop checked against the KJV atlas register."""
import json
from pathlib import Path
root=Path(__file__).resolve().parents[1]/'public/research/atlas'
places=json.loads((root/'places.json').read_text()); by_name={p['name']:p for p in places}
routes=[
 ('abraham','Abram: Ur to Egypt',[('Ur 1','Genesis 11:31'),('Haran','Genesis 12:4'),('Shechem','Genesis 12:6'),('Bethel 1','Genesis 12:8'),('Egypt','Genesis 12:10')]),
 ('paul-first','Paul: first missionary journey',[('Antioch 1','Acts 13:1'),('Salamis','Acts 13:5'),('Paphos','Acts 13:6'),('Perga','Acts 13:13'),('Antioch 2','Acts 13:14'),('Iconium','Acts 13:51'),('Lystra','Acts 14:6'),('Derbe','Acts 14:20'),('Lystra','Acts 14:21'),('Iconium','Acts 14:21'),('Antioch 2','Acts 14:21'),('Perga','Acts 14:25'),('Antioch 1','Acts 14:26')]),
 ('paul-second','Paul: second missionary journey',[('Antioch 1','Acts 15:35'),('Derbe','Acts 16:1'),('Lystra','Acts 16:1'),('Troas','Acts 16:8'),('Philippi','Acts 16:12'),('Thessalonica','Acts 17:1'),('Berea','Acts 17:10'),('Athens','Acts 17:15'),('Corinth','Acts 18:1'),('Ephesus','Acts 18:19'),('Caesarea','Acts 18:22'),('Antioch 1','Acts 18:22')]),
 ('paul-third','Paul: third missionary journey (named principal stops)',[('Antioch 1','Acts 18:22'),('Ephesus','Acts 19:1'),('Troas','Acts 20:5'),('Miletus','Acts 20:15'),('Tyre','Acts 21:3'),('Caesarea','Acts 21:8'),('Jerusalem','Acts 21:17')]),
 ('paul-rome','Paul: voyage to Rome',[('Caesarea','Acts 27:1'),('Sidon','Acts 27:3'),('Myra','Acts 27:5'),('Fair Havens','Acts 27:8'),('Malta','Acts 28:1'),('Syracuse','Acts 28:12'),('Rhegium','Acts 28:13'),('Puteoli','Acts 28:13'),('Rome','Acts 28:14')]),
 ('exile','Judah: captivity and return (endpoints)',[('Jerusalem','2 Kings 24:10'),('Babylon 1','2 Kings 24:15'),('Jerusalem','Ezra 1:3')])]
out=[]
for id,title,stops in routes:
 rows=[]
 for name,ref in stops:
  p=by_name[name]
  # Caesarea is the departure context in Acts 25–27, rather than a named location in 27:1.
  if name=='Caesarea' and ref=='Acts 27:1':ref='Acts 25:4'
  if not any(v['reference']==ref for v in p['references']):raise ValueError((name,ref,'Missing explicit place association'))
  rows.append({'place':p['id'],'reference':ref})
 out.append({'id':id,'title':title,'references':list(dict.fromkeys(s['reference'] for s in rows)),'stops':rows})
(root/'journeys.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n')
print('Validated',len(out),'narrative itineraries')
