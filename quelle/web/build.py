# Baut eine eigenständige Web-Version (eine HTML-Datei plus Symbol): python3 web/build.py
import re, base64, pathlib, zipfile
R = pathlib.Path(__file__).resolve().parent.parent; t = lambda f: (R / f).read_text()
css = re.sub(r'url\(([\w-]+\.(woff2|png|webp))\)', lambda m: f"url(data:{'font' if m[2] == 'woff2' else 'image'}/{m[2]};base64,{base64.b64encode((R / m[1]).read_bytes()).decode()})", t('style.css'))
head = '<style>' + css + '</style>\n<meta name="robots" content="noindex">\n<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="Stabil">\n<link rel="apple-touch-icon" href="icon.png"><link rel="icon" href="icon.png">'
html = t('index.html').replace('<link rel="stylesheet" href="style.css">', head)
for f in ('content.js', 'coins.js', 'logic.js', 'safe.js', 'app.js'): html = html.replace(f'<script src="{f}"></script>', '<script>' + t(f) + '</script>')
# Nur eigene Teile und die GitHub-API sind erlaubt, sonst darf die Seite nirgends hinfunken
csp = "default-src 'none'; script-src 'unsafe-inline' 'self'; style-src 'unsafe-inline'; img-src 'self' data:; font-src data:; connect-src 'self' https://api.github.com; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'"
html = html.replace('<meta charset="utf-8">', f'<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="{csp}">\n<meta name="referrer" content="no-referrer">\n<link rel="manifest" href="app.webmanifest">')
html = html.replace('</body>', "<script>if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});</script>\n</body>")
(R / 'web/index.html').write_text(html)
with zipfile.ZipFile(R / 'web/Stabil-Web.zip', 'w', zipfile.ZIP_DEFLATED) as z:
    for f in ('index.html', 'icon.png', 'app.webmanifest', 'sw.js'): z.write(R / 'web' / f, f)
