# Baut aus der Web-App ein einzelnes Scriptable-Skript: python3 scriptable/build.py
import re, base64, json, pathlib
R = pathlib.Path(__file__).resolve().parent.parent; t = lambda f: (R / f).read_text()
css = re.sub(r'url\(([\w-]+\.(woff2|png|webp))\)', lambda m: f"url(data:{'font' if m[2] == 'woff2' else 'image'}/{m[2]};base64,{base64.b64encode((R / m[1]).read_bytes()).decode()})", t('style.css'))
html = t('index.html').replace('<link rel="stylesheet" href="style.css">', '<style>' + css + '</style>')
links = "document.addEventListener('click',e=>{const a=e.target.closest('a[target]');if(a){e.preventDefault();location.href=a.href}});"
html = html.replace('<script src="content.js">', '<script>/*STORE*/' + links + '</script>\n<script src="content.js">')
for f in ('content.js', 'coins.js', 'logic.js', 'safe.js', 'app.js'):
    assert '</script' not in t(f); html = html.replace(f'<script src="{f}"></script>', '<script>' + t(f) + '</script>')
assert 'src="' not in html.split('<body>')[1].split('<script>')[0]
src = json.dumps({'html': html, 'logic': t('content.js') + t('logic.js')}, ensure_ascii=False).replace('\u2028', '\\u2028').replace('\u2029', '\\u2029')
js = t('scriptable/wrapper.js').replace('/*SRC*/', src, 1)
(R / 'scriptable/Stabil.js').write_text(js)
(R / 'scriptable/Stabil.scriptable').write_text(json.dumps({'always_run_in_app': False, 'icon': {'color': 'yellow', 'glyph': 'medal'}, 'name': 'Stabil', 'script': js, 'share_sheet_inputs': []}, ensure_ascii=False))
