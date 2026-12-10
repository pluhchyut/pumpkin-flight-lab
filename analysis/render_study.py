"""Render this project's limited Markdown report syntax without runtime dependencies."""
from pathlib import Path
import re,html
text=Path('analysis/BUILD-STUDY.md').read_text()
def inline(s):
 s=html.escape(s)
 s=re.sub(r'\[([^\]]+)\]\((https?://[^)]+)\)',r'<a href="\2" target="_blank" rel="noreferrer">\1</a>',s)
 s=re.sub(r'\*\*(.*?)\*\*',r'<strong>\1</strong>',s)
 s=re.sub(r'`([^`]+)`',r'<code>\1</code>',s)
 return s
lines=text.splitlines();out=[];i=0
while i<len(lines):
 line=lines[i]
 if not line.strip():i+=1;continue
 if line.startswith('#'):
  level=len(line)-len(line.lstrip('#'));out.append(f'<h{level}>{inline(line[level:].strip())}</h{level}>');i+=1;continue
 if line.startswith('|'):
  table=[]
  while i<len(lines) and lines[i].startswith('|'):
   table.append([v.strip() for v in lines[i].strip('|').split('|')]);i+=1
  out.append('<div class="table-wrap"><table><thead><tr>'+''.join('<th>'+inline(x)+'</th>' for x in table[0])+'</tr></thead><tbody>')
  for row in table[2:]:out.append('<tr>'+''.join('<td>'+inline(x)+'</td>' for x in row)+'</tr>')
  out.append('</tbody></table></div>')
  if table[0][0]=='Plates':out.append('<img src="/analysis/counterweight-comparison.png" alt="Counterweight comparison: distance increases more slowly than peak pivot load">')
  continue
 if line.startswith('- ') or re.match(r'^\d+\. ',line):
  ordered=bool(re.match(r'^\d+\. ',line));tag='ol' if ordered else 'ul';out.append('<'+tag+'>')
  while i<len(lines) and (lines[i].startswith('- ') or re.match(r'^\d+\. ',lines[i])):
   out.append('<li>'+inline(re.sub(r'^(?:- |\d+\. )','',lines[i]))+'</li>');i+=1
  out.append('</'+tag+'>');continue
 para=[]
 while i<len(lines) and lines[i].strip():para.append(lines[i]);i+=1
 out.append('<p>'+inline(' '.join(para))+'</p>')
style='''body{background:#f6f5f0;color:#283c31;max-width:1060px;margin:40px auto;padding:0 25px;font:15px/1.75 system-ui}h1,h2,h3{font-weight:600;line-height:1.25;margin:36px 0 18px;color:#204a3a}h1{font-size:36px;letter-spacing:-1px}h2{font-size:25px;border-top:1px solid #dce1d3;padding-top:30px}h3{font-size:18px}a{color:#286942}p,li{color:#52614e}strong{color:#293f31}li{margin-bottom:9px}.table-wrap{overflow:auto}table{border-collapse:collapse;width:100%;font-size:13px;background:#f0f1e8}th,td{border-bottom:1px solid #d7ddcf;padding:12px 15px;text-align:left}th{font-weight:600;background:#e7ecdf}td{color:#52614e}code{font-size:.9em;background:#e9edde;padding:2px 5px}img{max-width:100%;margin-top:20px}@media print{body{background:white;max-width:none;margin:0;font-size:11px}h2{break-after:avoid}table{font-size:10px}}'''
Path('web/study.html').write_text('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Trebuchet build study</title><style>'+style+'</style></head><body><a href="/">← Back to simulation</a><article>'+''.join(out)+'</article></body></html>')
