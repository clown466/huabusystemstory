const fs = require('fs');
const content = fs.readFileSync('temp.txt', 'utf8');
const newContent = content.replace(/<textarea\s+value=\{cell\}[\s\S]*?style=\{\{ minHeight: '40px' \}\}\s*\/>/, '<TableCellWidget\n                               initialValue={cell}\n                               rowIdx={rIdx + 1}\n                               colIdx={cIdx}\n                               onChange={handleCellChange}\n                             />');
fs.writeFileSync('src/features/canvas/nodes/TableEditorNode.tsx', newContent);
