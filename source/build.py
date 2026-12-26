css = ''.join(open(f).read() for f in ['style.css','style2.css','style3.css'])
js = '{\n' + '\n'.join(open(f).read() for f in ['i18n.js','icons.js','core.js','store.js','orgstore.js','public.js','app.js','app2.js','org.js','main.js']) + '\n}'
js = js.replace('__PHOTO__', 'data:image/jpeg;base64,' + open('photo.b64').read())
html = f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Dharohar</title><meta name="theme-color" content="#0B101B">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Noto+Sans+Devanagari:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>{css}</style></head>
<body><a href="#main" class="vh">Skip to content</a><div id="root"><div style="min-height:100vh;display:grid;place-items:center;font-family:system-ui;color:#A9AFBC">Opening Dharohar…</div></div><div id="toasts" aria-live="polite" role="status"></div>
<script>{js}</script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js" defer></script>
</body></html>'''
open('index.html','w').write(html); print(len(html))
