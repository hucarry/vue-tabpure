"""Build a validated extension ZIP from the verified dist directory."""
import hashlib
import io
import json
import re
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

root = Path(__file__).resolve().parents[1]
dist = root / 'dist'
version = json.loads((root / 'package.json').read_text('utf8'))['version']
if not re.fullmatch(r'\d+(?:\.\d+){2,3}', version):
    raise ValueError('Invalid version')
for path in [root / 'public/manifest.json', dist / 'manifest.json', root / 'package-lock.json']:
    if json.loads(path.read_text('utf8'))['version'] != version:
        raise ValueError(f'Version mismatch in {path}')
buffer = io.BytesIO()
with ZipFile(buffer, 'w') as archive:
    for path in sorted(dist.rglob('*')):
        if not path.is_file():
            continue
        name = path.relative_to(dist).as_posix()
        if not path.resolve().is_relative_to(dist.resolve()) or path.suffix.lower() not in {
            '.js', '.css', '.html', '.json', '.ico', '.svg', '.png', '.jpg', '.webp', '.woff2'
        }:
            raise ValueError(f'Unexpected release file {name}')
        archive.writestr(ZipInfo(name), path.read_bytes(), compress_type=ZIP_DEFLATED)
with ZipFile(buffer) as archive:
    if archive.testzip() or not {'index.html', 'manifest.json', 'theme-init.js'} <= set(archive.namelist()):
        raise ValueError('Invalid package')
output = root / f'TabPure-v{version}.zip'
data = buffer.getvalue()
if output.exists() and output.read_bytes() != data:
    output = root / f'TabPure-v{version}-{hashlib.sha256(data).hexdigest()[:10]}.zip'
if not output.exists():
    with output.open('xb') as target:
        target.write(data)
if output.read_bytes() != data:
    raise ValueError('Package verification failed')
print(output.name, len(data), 'bytes', 'SHA-256', hashlib.sha256(data).hexdigest())
