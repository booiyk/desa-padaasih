from pathlib import Path
import base64,re,mimetypes
dest=Path('dist');dest.mkdir(exist_ok=True)
h=Path('index.html').read_text()
h=h.replace('<link rel="manifest" href="app.webmanifest">',"")
def uri(file):
 p=Path(file)
 t=mimetypes.guess_type(p.name)[0] or 'application/octet-stream'
 return 'data:'+t+';base64,'+base64.b64encode(p.read_bytes()).decode()
h=re.sub(r'<link rel="preload".*?>\n','',h)
h=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+Path(m[1]).read_text()+'</style>',h)
h=h.replace('</head>', '<meta name="portal" content="demo"></head>')
h=re.sub(r'<script src="(js/[^"]+)".*?</script>',lambda m:'<script>\n'+Path(m[1]).read_text()+'\n</script>',h)
h=re.sub(r'(?<![\w/])(?:\.\./)?((?:foto|font)/[\w.-]+\.(?:webp|woff2)|ikon(?:-180)?\.(?:svg|png))',lambda m:uri(m[1]),h)
licenses='\n'.join(p.read_text() for p in Path('font').glob('LISENSI*'))
h=h.replace('</body>', '<!--\n'+licenses.replace('--','- -')+'\n-->\n</body>')
(dest/'Padaasih-V25.html').write_text(h)
