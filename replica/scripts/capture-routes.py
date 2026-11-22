"""Download the public documents and their observed source assets."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlsplit, urljoin, unquote
import json
import re
import subprocess

root = Path(__file__).resolve().parent.parent
captured = root / 'src/captured'
origin = 'https://developers.openai.com'
records = json.loads((root / 'qa/expansion/records.json').read_text())
routes = {'/': 'index.html'}
assets = json.loads((captured / 'assets.json').read_text())
pending = set()

def download(url, target):
    target.parent.mkdir(parents=True, exist_ok=True)
    result = subprocess.run(['curl', '-fLsS', '--retry', '2', '--max-time', '45', url, '-o', str(target)], capture_output=True)
    if result.returncode:
        return (url, False)
    return (url, True)

for record in records:
    if not record['key'].endswith('-desktop') or '-local-' in record['key']:
        continue
    path = record['path']
    name = 'routes/' + record['key'].removesuffix('-desktop') + '.html'
    url, ok = download(origin + path, captured / name)
    if not ok:
        raise RuntimeError('Document download failed: ' + url)
    routes[path] = name

for file in (root / 'qa/expansion').glob('*/inventory.json'):
    if '-local-' in file.parent.name:
        continue
    for item in json.loads(file.read_text())['assets']:
        if item['kind'] in ['script', 'stylesheet', 'font', 'image', 'video']:
            pending.add(item['url'])

def discover(text, base, html=False):
    if html:
        refs = re.findall(r'(?:src|component-url|renderer-url)=["\']([^"\']+)', text)
        refs += re.findall(r'<link\b[^>]*href=["\']([^"\']+)', text)
    else:
        refs = re.findall(r'(?:from\s*|import\s*\()["\'`]([^"\'`]+)', text)
        refs += re.findall(r'url\(["\']?([^\)"\']+)', text)
    for ref in refs:
        if ref.startswith(('data:', '#')) or '${' in ref or ref.endswith('.md'):
            continue
        url = urljoin(base, ref.replace('&amp;', '&'))
        if urlsplit(url).scheme in ['http', 'https']:
            pending.add(url)

for path, file in routes.items():
    discover((captured / file).read_text(), origin + path, True)

seen = set()
failures = []
while pending - seen:
    batch = sorted(pending - seen)
    seen.update(batch)
    jobs = []
    for url in batch:
        parsed = urlsplit(url)
        if any(s in url for s in ['Analytics.', 'DocsAgentLauncher.', 'WebMcp.', 'chatkit.js', 'ClientRouter.']):
            continue
        local = parsed.path if parsed.netloc == 'developers.openai.com' else '/vendor/' + parsed.netloc + parsed.path
        if not Path(local).suffix or '..' in local.split('/'):
            continue
        target = root / 'public' / unquote(local.lstrip('/'))
        assets[url] = local
        if target.exists():
            if target.suffix in ['.css', '.js']:
                discover(target.read_text(), url)
        else:
            jobs.append((url, target))
    with ThreadPoolExecutor(max_workers=12) as pool:
        results = list(pool.map(lambda pair: download(*pair), jobs))
    for (url, target), (_, ok) in zip(jobs, results):
        if not ok:
            failures.append(url)
            assets.pop(url, None)
        elif target.suffix in ['.css', '.js']:
            discover(target.read_text(), url)
    print('Asset batch:', len(batch), 'downloaded:', len(jobs), 'failures:', len(failures), flush=True)

(captured / 'routes.json').write_text(json.dumps(routes, indent=2) + '\n')
(captured / 'assets.json').write_text(json.dumps(assets, indent=2) + '\n')
(captured / 'download-failures.json').write_text(json.dumps(failures, indent=2) + '\n')
print('Captured', len(routes), 'routes and', len(assets), 'asset URLs.')
