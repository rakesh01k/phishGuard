"""Build the Word report from PhishGuard_Report.md with local figures."""
from pathlib import Path
import re
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'report' / 'PhishGuard_Report.md'
OUTPUT = ROOT / 'report' / 'PhishGuard_Report.docx'

doc = Document()
sec = doc.sections[0]
sec.top_margin = Inches(.72); sec.bottom_margin = Inches(.7)
sec.left_margin = Inches(.82); sec.right_margin = Inches(.82)
styles = doc.styles
styles['Normal'].font.name = 'Aptos'; styles['Normal'].font.size = Pt(10)
styles['Normal'].font.color.rgb = RGBColor(45, 55, 72)
styles['Normal'].paragraph_format.space_after = Pt(6)
for style_name, size, color in [('Heading 1', 15, '12304A'), ('Heading 2', 12, '087E83')]:
    st = styles[style_name]; st.font.name = 'Aptos Display'; st.font.size = Pt(size); st.font.bold = True
    st.font.color.rgb = RGBColor.from_string(color); st.paragraph_format.space_before = Pt(11); st.paragraph_format.space_after = Pt(5)
styles['Title'].font.name = 'Aptos Display'; styles['Title'].font.size = Pt(24); styles['Title'].font.bold = True
styles['Title'].font.color.rgb = RGBColor(18, 48, 74)
# Small footer page number field.
footer = sec.footer.paragraphs[0]
footer.alignment = WD_ALIGN_PARAGRAPH.RIGHT
run = footer.add_run('PhishGuard · CSE305  |  '); run.font.size = Pt(8); run.font.color.rgb = RGBColor(110, 125, 140)
fld = OxmlElement('w:fldSimple'); fld.set(qn('w:instr'), 'PAGE'); footer._p.append(fld)

text = SOURCE.read_text(encoding='utf-8').splitlines()
inline = re.compile(r'(\*\*.*?\*\*|`.*?`|\[[^\]]+\]\([^)]+\)|(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*))')
def add_rich(paragraph, text):
    pos = 0
    for m in inline.finditer(text):
        if m.start() > pos: paragraph.add_run(text[pos:m.start()])
        token = m.group(0)
        if token.startswith('**'):
            paragraph.add_run(token[2:-2]).bold = True
        elif token.startswith('`'):
            r = paragraph.add_run(token[1:-1]); r.font.name='Menlo'; r.font.size=Pt(9); r.font.color.rgb=RGBColor(8, 112, 118)
        elif token.startswith('*'):
            paragraph.add_run(token[1:-1]).italic = True
        else:
            paragraph.add_run(token[1:token.index('](')])
        pos = m.end()
    if pos < len(text): paragraph.add_run(text[pos:])

paragraph_lines=[]
def flush():
    if not paragraph_lines: return
    content=' '.join(x.strip() for x in paragraph_lines).strip()
    paragraph_lines.clear()
    if content:
        p=doc.add_paragraph(); add_rich(p,content)

for line in text:
    if line.startswith('## '):
        flush(); title=line[3:].strip()
        p=doc.add_paragraph(title, style='Heading 1')
        p.paragraph_format.keep_with_next=True
        continue
    if line.startswith('!['):
        flush()
        match=re.match(r'!\[([^\]]*)\]\(([^)]+)\)',line)
        if match:
            image_path=(SOURCE.parent / match.group(2)).resolve()
            if image_path.exists():
                p=doc.add_paragraph(); p.alignment=WD_ALIGN_PARAGRAPH.CENTER
                p.add_run().add_picture(str(image_path),width=Inches(6.25))
            else:
                p=doc.add_paragraph(f'[Figure pending: {match.group(1)}]')
                p.runs[0].italic=True; p.runs[0].font.color.rgb=RGBColor(155,80,60)
        continue
    if not line.strip(): flush(); continue
    if line.strip() == '---': flush(); continue
    paragraph_lines.append(line)
flush()
# Avoid headings stranded at the foot of a page.
for p in doc.paragraphs:
    if p.style.name.startswith('Heading'):
        p.paragraph_format.keep_with_next=True

doc.core_properties.title='PhishGuard URL-Based Phishing Detection Project Report'
doc.core_properties.subject='CSE305 Machine Learning Fundamentals final project'
doc.core_properties.author='PhishGuard project'
doc.save(OUTPUT)
print(OUTPUT)
