"""Prepare source-faithful local OpenAI Developers documents."""
from pathlib import Path
from urllib.parse import urlsplit
import json
import re

root = Path(__file__).resolve().parent.parent
captured = root / 'src' / 'captured'
assets = json.loads((captured / 'assets.json').read_text())
routes = json.loads((captured / 'routes.json').read_text())

# Keep the original styles, components, animations, search and mobile navigation.
# The replica has no account/session, telemetry or Docs Agent backend.
def scripts(match):
    tag, body = match.group(1), match.group(2)
    if any(name in tag for name in ['ClientRouter.', 'Analytics.', 'DocsAgentLauncher.', 'WebMcp.', 'chatkit.js']):
        return ''
    if any(name in body for name in ['window.si||', 'initializeDocsAgentLauncher()', '__docsAgentChatKitMoveGuardInstalled']):
        return ''
    return match.group(0)
for route, source in routes.items():
    html = (captured / source).read_text()
    html = re.sub(r'<script\b([^>]*)>(.*?)</script>', scripts, html, flags=re.S)
    # Preserve source href markup: its CSS uses href values for external arrows.
    for remote, local in sorted(assets.items(), key=lambda pair: -len(pair[0])):
        html = html.replace(remote, local)
    # Public source documents can carry different deployment cache keys while
    # importing identical module files. One URL per module avoids two Reacts.
    html = re.sub(r'\?dpl=dpl_[A-Za-z0-9_-]+', '', html)
    html = re.sub(r'<meta\b[^>]*name="robots"[^>]*>', '', html)
    injection = '<meta name="robots" content="noindex,nofollow">'
    injection += '<script id="replica-route-index" type="application/json">' + json.dumps(list(routes)) + '</script>'
    injection += '<script type="module" src="/replica-interactions.js"></script>'
    html = html.replace('</head>', injection + '</head>')
    html = re.sub(r'\sdata-chatkit-(?:api-url|domain-key)="[^\"]*"', '', html)
    destination = root / ('src/replica.html' if route == '/' else 'public/' + route.strip('/') + '/index.html')
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text(html)

for file in (root / 'public').rglob('*'):
    if file.suffix not in ['.css', '.js']:
        continue
    text = file.read_text()
    for remote, local in sorted(assets.items(), key=lambda pair: -len(pair[0])):
        text = text.replace(remote, local)
    text = re.sub(r'\?dpl=dpl_[A-Za-z0-9_-]+', '', text)
    file.write_text(text)
print('Prepared', len(routes), 'source pages with', len(assets), 'local asset URLs.')
