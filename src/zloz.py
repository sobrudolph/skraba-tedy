# Zabalí obrázky (webp) a hra.js do jediného súboru ../index.html
import os, base64, glob, json, hashlib
from PIL import Image
import io
os.chdir(os.path.dirname(os.path.abspath(__file__))); O = {}
for f in sorted(glob.glob('obr/*.png')):
    im = Image.open(f); n = os.path.basename(f)[:-4]
    if n[0] == '_': continue
    if n in ('papier', 'obloha', 'trava'): im = im.convert('RGB')
    b = io.BytesIO(); im.save(b, 'WEBP', quality=84 if n in ('hlava', 'telo', 'skraba', 'tedy', 'pes', 'chvost', 'rukaL', 'rukaP', 'smiech1', 'smiech2') else 66, alpha_quality=70, method=5); O[n] = base64.b64encode(b.getvalue()).decode()
h = open('sablona.html', encoding='utf8').read().replace('/*OBR*/', json.dumps(O)).replace('/*HRA*/', open('hra.js', encoding='utf8').read())
v = hashlib.sha1(h.encode()).hexdigest()[:12]; h = h.replace('/*VERZIA*/', v); open('../verzia.txt', 'w', newline='\n').write(v + '\n') # podľa verzie sa hra na ploche sama obnoví
open('../index.html', 'w', encoding='utf8', newline='\n').write(h); print('index.html', len(h) // 1024, 'kB')
