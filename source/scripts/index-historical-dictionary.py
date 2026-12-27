"""Index detected entry headings; do not silently correct source OCR."""
import json,re
from pathlib import Path
root=Path(__file__).resolve().parents[1];source=json.loads((root/'public/research/facsimiles/bible-wordbook-1884.json').read_text())
pattern=re.compile(r'^([A-Z][A-Za-z][A-Za-z \-]{0,35})\s*[,\.]\s*((?:sb|adj|adv|v|prep|conj|pron)\b[^\n]{0,120})',re.M)
rows=[]
for page in source['pages']:
 for match in pattern.finditer(page['text']):
  rows.append({'id':f'ww-{page["leaf"]:04}-{len(rows)+1:04}','term':match[1].strip(),'partOfSpeech':match[2].split('.')[0].split()[0],'leaf':page['leaf'],'start':match.start()})
out=root/'public/research/dictionary';out.mkdir(exist_ok=True)
(out/'historical-index.json').write_text(json.dumps(rows,ensure_ascii=False,separators=(',',':'))+'\n')
(out/'manifest.json').write_text(json.dumps({'headings':len(rows),'source':source['record']['source'],'ocrSha256':source['record']['ocrSha256'],'method':'Headings detected from the original OCR by headword and grammatical abbreviation. Repeated headwords retain separate entry IDs. This index is not a corrected or exhaustive transcription of every glossary entry. Entry pages point to the exact scan and the complete source reader. Source spellings remain; no historical pronunciation is invented.'},indent=2)+'\n')
print(len(rows),'historical entry headings indexed')
