"""Independent readers for the offline export QA. Run after browser.js, perf.js and examples.js."""
from pathlib import Path
from zipfile import ZipFile
import os
import sys
import re
import json
import subprocess
from openpyxl import load_workbook
from docx import Document

directory = Path(sys.argv[1] if len(sys.argv)>1 else 'checks')
def text(path):
    return subprocess.check_output(['pdftotext', '-layout', str(path), '-']).decode()
def verify(path):
    with ZipFile(path) as z:
        assert z.testzip() is None
    w=load_workbook(path)
    assert len(w.sheetnames)==11
    for ws in w:
        assert ws.freeze_panes=='A2' and ws.auto_filter.ref
        for row in ws:
            for c in row:
                assert c.data_type!='f' and not c.hyperlink
                assert 'Внутреннее:' not in str(c.value)
    return w
w=verify(directory/'all.xlsx')
assert w['Материалы']['B3'].value=='=Письмо & <тест>' and w['Материалы']['B3'].data_type=='s'
pairs=[r for r in w['Связи'].values if 'D-007' in r]
assert len(pairs)==1 and pairs[0][2]=='F-003' and pairs[0][5]=='стр. 7'
project=json.loads((directory/'roundtrip.json').read_text())
assert {row[8] for row in list(w['Связи'].values)[1:]}=={l['id'] for l in project['links']}
selection=load_workbook(directory/'selection.xlsx').active
assert selection.max_row==2 and 'F-003' in selection['A2'].value
pdf=text(directory/'filtered.pdf')
assert 'F-003' in pdf and 'F-002' not in pdf and 'D-007' in pdf and 'стр. 7' in pdf
for f in [directory/'plan.pdf',*Path('examples').glob('*.pdf')]:
    s=text(f)
    assert 'Внутреннее:' not in s and 'Choose File' not in s and 'Печать / PDF' not in s
    print(f.name, s.count('\f'), 'pages')
s=text(directory/'plan.pdf')
assert 'Запрос направлен' in s and s.count('Сведения и источники')==s.count('\f')
for name in [directory/'plan.docx',Path('examples/Preparation.docx')]:
    doc='\n'.join(p.text for p in Document(name).paragraphs)
    assert 'Внутреннее:' not in doc and 'F-002' in doc
verify(Path('examples/Case.xlsx'))
bulk=load_workbook(directory/'bulk.xlsx',read_only=True)
assert sum(1 for _ in bulk['Связи'].values)==3201
bulk.close()
big=text(directory/'bulk.pdf')
assert len(set(re.findall(r'E-\d{3}',big)))==400
print('PASS: XLSX, DOCX, PDF; 400 events, 3200 links, bulk pages:',big.count('\f'))
