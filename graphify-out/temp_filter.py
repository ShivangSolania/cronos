import json
from pathlib import Path
detect = json.loads(Path('graphify-out/.graphify_detect.json').read_text(encoding='utf-8'))
scan_root = Path(detect['scan_root'])

filtered_files = {'code': [], 'document': [], 'paper': [], 'image': [], 'video': []}
for cat, files in detect.get('files', {}).items():
    for f in files:
        rel = Path(f).relative_to(scan_root)
        if len(rel.parts) > 0 and rel.parts[0] in ['packages', 'docs']:
            filtered_files.setdefault(cat, []).append(f)

detect['files'] = filtered_files
detect['total_files'] = sum(len(v) for v in filtered_files.values())

Path('graphify-out/.graphify_detect.json').write_text(json.dumps(detect, ensure_ascii=False), encoding='utf-8')
