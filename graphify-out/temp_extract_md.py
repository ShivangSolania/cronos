from pathlib import Path

content = Path('graphify-out/GRAPH_REPORT.md').read_text(encoding='utf-8')
lines = content.split('\n')
capturing = False
output = []
for line in lines:
    if line.startswith('## God Nodes') or line.startswith('## Surprising Connections') or line.startswith('## Suggested Questions'):
        capturing = True
        output.append(line)
    elif line.startswith('## ') and capturing:
        capturing = False
    elif capturing:
        output.append(line)

Path('graphify-out/summary.md').write_text('\n'.join(output), encoding='utf-8')
