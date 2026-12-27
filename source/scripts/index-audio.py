"""Index original recording metadata without manufacturing transcript timestamps."""
import json,re
from pathlib import Path
root=Path(__file__).resolve().parents[1];out=root/'public/research/audio';out.mkdir(exist_ok=True)
m=json.loads((root/'data-sources/kjv-audio-metadata.json').read_text());books=json.loads((root/'public/scripture/index.json').read_text());byname={b['name']:b for b in books}
tracks=[];coverage=set();overlaps=[]
for f in m['files']:
 if f.get('format')!='128Kbps MP3' or f.get('source')!='original':continue
 title=f['title'];match=re.match(r'\d+ - (.*?) (?:Ch\.\s*)?(\d+)(?:\s*-\s*(\d+))?$',title)
 if not match:raise ValueError(title)
 name=match[1].replace('Phillipians','Philippians');book=byname[name];a,b=int(match[2]),int(match[3] or match[2]);assert 1<=a<=b<=book['chapters']
 for c in range(a,b+1):
  key=(book['id'],c)
  if key in coverage:overlaps.append({'track':f['name'],'chapter':key})
  coverage.add(key)
 tracks.append({'id':'lv-kjv-'+f['name'].split('_')[1],'title':title,'book':book['id'],'bookName':book['name'],'firstChapter':a,'lastChapter':b,'duration':float(f['length']),'reader':'Michael Armenta','year':'2020','url':'/lectures/readings/'+f['name'].split('_')[1],'audioUrl':'https://archive.org/download/'+m['metadata']['identifier']+'/'+f['name'],'source':'https://archive.org/details/'+m['metadata']['identifier'],'catalogueUrl':'https://librivox.org/bible-complete-king-james-version/','rights':'LibriVox public-domain recording in the USA; Internet Archive source metadata uses the Public Domain Mark.','transcriptStatus':'Chapter labels from source metadata; no verified timed transcript supplied.'})
assert len(coverage)==1189
(out/'readings.json').write_text(json.dumps(tracks,ensure_ascii=False,separators=(',',':'))+'\n')
(out/'manifest.json').write_text(json.dumps({'schema':'veymont.audio/1','tracks':len(tracks),'chaptersInSourceLabels':len(coverage),'sourceLabelOverlaps':overlaps,'reader':'Michael Armenta','year':2020,'source':'https://archive.org/metadata/'+m['metadata']['identifier'],'method':'Source chapter labels retained, including overlapping boundaries and the source spelling Phillipians. Canonical navigation corrects that display spelling separately. Labels do not establish the precise spoken start/end or a verified transcript. No timestamps invented. Audio is streamed from the original provider; no multi-gigabyte duplicate is hosted.'},indent=2)+'\n')
print('Indexed',len(tracks),'recordings; source labels cover all',len(coverage),'chapters')
