"""Compare equal-viewport browser captures; keep unscaled detailed pairs."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageChops, ImageStat
import json

root = Path(__file__).resolve().parent.parent / 'qa/expansion'
records = json.loads((root / 'records.json').read_text())
by_key = {record['key']: record for record in records}
summary = []
for key, source in by_key.items():
    if '-local-' in key:
        continue
    local_key = key.replace('-desktop', '-local-desktop').replace('-mobile', '-local-mobile')
    if local_key not in by_key:
        continue
    local = by_key[local_key]
    pairs, differences = [], []
    for index, (sf, lf) in enumerate(zip(source['files'], local['files'])):
        a, b = Image.open(sf).convert('RGB'), Image.open(lf).convert('RGB')
        assert a.size == b.size, (key, a.size, b.size)
        differences.append(round(sum(ImageStat.Stat(ImageChops.difference(a, b)).mean) / 3, 4))
        if index in [0, len(source['files']) // 2, len(source['files']) - 1]:
            pairs.append((index, a, b))
    w, h = pairs[0][1].size
    out = Image.new('RGB', (w * 2, (h + 24) * len(pairs)), '#ddd')
    draw = ImageDraw.Draw(out)
    for row, (index, a, b) in enumerate(pairs):
        y = row * (h + 24)
        draw.text((8, y + 4), f'{key}, frame {index}: SOURCE | LOCAL; RGB difference {differences[index]}', fill='black')
        out.paste(a, (0, y + 24))
        out.paste(b, (w, y + 24))
    out.save(root / (key + '-comparison.jpg'), quality=92)
    summary.append({'key': key, 'sourceHeight': source['metrics']['height'], 'localHeight': local['metrics']['height'],
                    'sourceFrames': len(source['files']), 'localFrames': len(local['files']), 'diffs': differences})

(root / 'comparison-metrics.json').write_text(json.dumps(summary, indent=2) + '\n')
for surface in ['desktop', 'mobile']:
    entries = [s for s in summary if s['key'].endswith(surface)]
    tw, th = (660, 250) if surface == 'desktop' else (260, 310)
    cols = 2 if surface == 'desktop' else 4
    out = Image.new('RGB', (tw * cols, th * ((len(entries) + cols - 1) // cols)), '#ddd')
    draw = ImageDraw.Draw(out)
    for i, entry in enumerate(entries):
        key = entry['key']
        x, y = (i % cols) * tw, (i // cols) * th
        draw.text((x + 5, y + 4), key + ' source | local', fill='black')
        for j, record in enumerate([by_key[key], by_key[key.replace('-' + surface, '-local-' + surface)]]):
            image = Image.open(record['files'][0])
            image.thumbnail((tw // 2, th - 24))
            out.paste(image, (x + j * (tw // 2), y + 24))
    out.save(root / (surface + '-overview.jpg'), quality=92)

# Focused, original-scale text/code/TOC proof.
source = Image.open(by_key['quickstart-desktop']['files'][0])
local = Image.open(by_key['quickstart-local-desktop']['files'][0])
crop = (265, 240, 1295, 850)
a, b = source.crop(crop), local.crop(crop)
out = Image.new('RGB', (a.width * 2, a.height + 24), '#ddd')
ImageDraw.Draw(out).text((8, 4), 'Quickstart typography, code and table of contents: SOURCE | LOCAL', fill='black')
out.paste(a, (0, 24)); out.paste(b, (a.width, 24)); out.save(root / 'focused-code-toc.jpg', quality=95)
print(json.dumps([{'key': s['key'], 'heightMatches': s['sourceHeight'] == s['localHeight'], 'maxDifference': max(s['diffs'])} for s in summary]))
