# Step 3: round and merge the outputs of prep_chart_data.py and prep_regressions.py
# into data.json, then embed that data in ../index.html (the line starting "const D=").
import json, re
def r(o):
    if isinstance(o, float): return round(o, 4)
    if isinstance(o, dict): return {k: r(v) for k, v in o.items()}
    if isinstance(o, list): return [r(v) for v in o]
    return o
d = r(json.load(open('data.json')))
d['regs'] = json.load(open('regs.json'))
s = json.dumps(d, separators=(',', ':'))
open('data.json', 'w').write(s)
html = open('../index.html', encoding='utf-8').read()
html = re.sub(r'const D=\{.*?\};\n', lambda m: 'const D=' + s + ';\n', html, count=1, flags=re.S)
open('../index.html', 'w', encoding='utf-8').write(html)
print('data.json written and embedded in index.html')
