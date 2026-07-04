import json
from pathlib import Path
from collections import Counter

detect = json.loads(Path('graphify-out/.graphify_detect.json').read_text(encoding='utf-8'))
scan_root = Path(detect['scan_root'])
all_files = []
for cat in ['code', 'document', 'paper', 'image', 'video']:
    all_files.extend(detect.get('files', {}).get(cat, []))

counts = Counter()
for f in all_files:
    try:
        p = Path(f)
        if str(p).startswith(str(scan_root / 'graphify-out')):
            continue
        rel = p.relative_to(scan_root)
        if len(rel.parts) > 1:
            counts[rel.parts[0]] += 1
        else:
            counts['(root)'] += 1
    except ValueError:
        pass

for k, v in counts.most_common(5):
    print(f"{k}: {v}")
