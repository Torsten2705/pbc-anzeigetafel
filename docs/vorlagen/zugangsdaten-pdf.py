#!/usr/bin/env python3
"""Baut docs/Links-und-Zugangsdaten-PBC.pdf aus docs/vorlagen/zugangsdaten.html.
Jedes <span class="f" data-f="…"> wird ein ausfüllbares Textfeld. Aufruf aus dem Repository:
    python3 docs/vorlagen/zugangsdaten-pdf.py
Braucht Node mit Playwright sowie pypdf und pdfplumber."""
import json, os, subprocess, tempfile
import pdfplumber
from pypdf import PdfReader, PdfWriter
from pypdf.generic import (ArrayObject, BooleanObject, DictionaryObject, FloatObject,
                           NameObject, NumberObject, TextStringObject)

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'docs', 'vorlagen', 'zugangsdaten.html')
OUT = os.path.join(ROOT, 'docs', 'Links-und-Zugangsdaten-PBC.pdf')
FOOT = ('<div style="font-size:8pt;color:#6b778c;width:100%;padding:0 15mm;display:flex;justify-content:space-between;'
        'font-family:Arial"><span>PBC Gelnhausen e.V. · Links und Zugangsdaten · ausgefüllt vertraulich</span>'
        '<span>Seite <span class="pageNumber"></span> von <span class="totalPages"></span></span></div>')

JS = r'''
const {chromium}=require('playwright');
(async()=>{const [src,out,clean,foot]=process.argv.slice(2);const b=await chromium.launch();const p=await b.newPage();
await p.goto('file://'+src);await p.evaluate(()=>document.fonts.ready);
const opt={format:'A4',printBackground:true,displayHeaderFooter:true,headerTemplate:'<span></span>',footerTemplate:foot,margin:{top:'12mm',bottom:'15mm',left:'14mm',right:'14mm'}};
await p.pdf(Object.assign({path:clean},opt)); // endgültige Fassung ohne Marker
// Marker in jedes Feld schreiben (winzig, weiß): daran findet das Python-Skript die Position
await p.evaluate(()=>document.querySelectorAll('.f').forEach(e=>{e.innerHTML=`<i style="font:1px Arial;color:#f7faff;display:block;line-height:1px;padding:0;margin:0">QQ${e.dataset.f}QQ</i>`}));
await p.pdf(Object.assign({path:out},opt)); // gleiche Seiten mit Markern, nur zum Ausmessen
const sizes=await p.evaluate(()=>{const o={};document.querySelectorAll('.f').forEach(e=>{const r=e.getBoundingClientRect();o[e.dataset.f]=[r.width*72/96,r.height*72/96]});return o});
console.log(JSON.stringify(sizes));await b.close()})();
'''

def main():
    with tempfile.TemporaryDirectory() as tmp:
        raw, clean, js = os.path.join(tmp, 'marker.pdf'), os.path.join(tmp, 'sauber.pdf'), os.path.join(tmp, 'r.js')
        open(js, 'w').write(JS)
        env = dict(os.environ, NODE_PATH=subprocess.run(['npm', 'root', '-g'], capture_output=True, text=True).stdout.strip())
        sizes = json.loads(subprocess.run(['node', js, SRC, raw, clean, FOOT], check=True, capture_output=True, text=True, env=env).stdout)
        # Marker suchen: linke obere Ecke des Feldes
        pos = {}
        with pdfplumber.open(raw) as pdf:
            for i, page in enumerate(pdf.pages):
                for w in page.extract_words(keep_blank_chars=False, x_tolerance=0.5):
                    t = w['text']
                    if t.startswith('QQ') and t.endswith('QQ'):
                        pos[t[2:-2]] = (i, w['x0'], w['top'], page.height)
        missing = set(sizes) - set(pos)
        if missing: raise SystemExit('Felder nicht gefunden: ' + ', '.join(sorted(missing)))
        rd = PdfReader(clean)
        if len(rd.pages) != len(PdfReader(raw).pages): raise SystemExit('Seitenzahl weicht ab')
        wr = PdfWriter(); wr.append(rd)
        helv = DictionaryObject({NameObject('/Type'): NameObject('/Font'), NameObject('/Subtype'): NameObject('/Type1'),
                                 NameObject('/BaseFont'): NameObject('/Helvetica'), NameObject('/Encoding'): NameObject('/WinAnsiEncoding')})
        helv_ref = wr._add_object(helv)
        fields = ArrayObject()
        for name, (pi, x0, top, ph) in sorted(pos.items(), key=lambda kv: (kv[1][0], kv[1][2], kv[1][1])):
            w, h = sizes[name]
            x, y_top = x0 - 0.5, ph - top + 0.5  # Marker sitzt ganz oben links im Kasten
            rect = [x + 1, y_top - h + 1, x + w - 1, y_top - 1]
            page = wr.pages[pi]
            annot = DictionaryObject({
                NameObject('/Type'): NameObject('/Annot'), NameObject('/Subtype'): NameObject('/Widget'),
                NameObject('/FT'): NameObject('/Tx'), NameObject('/T'): TextStringObject(name),
                NameObject('/Rect'): ArrayObject([FloatObject(round(v, 2)) for v in rect]),
                NameObject('/F'): NumberObject(4), NameObject('/DA'): TextStringObject('/Helv 10 Tf 0.08 0.13 0.24 rg'),
                NameObject('/V'): TextStringObject(''), NameObject('/P'): page.indirect_reference,
            })
            ref = wr._add_object(annot)
            page.setdefault(NameObject('/Annots'), ArrayObject()).append(ref)
            fields.append(ref)
        wr._root_object[NameObject('/AcroForm')] = DictionaryObject({
            NameObject('/Fields'): fields, NameObject('/NeedAppearances'): BooleanObject(True),
            NameObject('/DA'): TextStringObject('/Helv 10 Tf 0 g'),
            NameObject('/DR'): DictionaryObject({NameObject('/Font'): DictionaryObject({NameObject('/Helv'): helv_ref})}),
        })
        wr.add_metadata({'/Title': 'PBC-App – Links und Zugangsdaten', '/Author': 'PBC Gelnhausen e.V.'})
        with open(OUT, 'wb') as f: wr.write(f)
        print(f'{OUT}: {len(rd.pages)} Seiten, {len(fields)} Felder')

if __name__ == '__main__':
    main()
