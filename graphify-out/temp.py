import json
from pathlib import Path
content = Path('graphify-out/.graphify_detect.json').read_bytes()
text = content.decode('utf-16') if content.startswith(b'\xff\xfe') else content.decode('utf-8')
Path('graphify-out/.graphify_detect.json').write_text(text, encoding='utf-8')
data = json.loads(text)
print(f"Corpus: {data.get('total_files', 0)} files - ~{data.get('total_words', 0)} words")
for k, v in data.get('files', {}).items():
    if v:
        print(f"  {k}: {len(v)} files")
if data.get('skipped_sensitive'):
    print(f"skipped_sensitive: {len(data.get('skipped_sensitive', []))}")
