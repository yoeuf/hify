const fs = require('fs');
const path = require('path');

const srcDir = '/home/soggyfries/Projects/hify/desktop-app/src/components';
const subdirs = ['ui', 'layout', 'importers', 'features'];

subdirs.forEach(subdir => {
  const dirPath = path.join(srcDir, subdir);
  if (!fs.existsSync(dirPath)) return;
  const files = fs.readdirSync(dirPath).filter(f => f.endsWith('.tsx') || f.endsWith('.ts'));
  
  files.forEach(file => {
    const filePath = path.join(dirPath, file);
    let content = fs.readFileSync(filePath, 'utf8');
    let changed = false;

    // We need to fix imports like from "../lib/api" to "../../lib/api"
    // And from "../utils/excel" to "../../utils/excel"
    // And from "../store/auth" to "../../store/auth"
    // And from "../hooks/useSidebar" to "../../hooks/useSidebar"
    // BUT we must not break the ones we already fixed like "../ui/CollectionButtons"
    
    // We can just find all imports starting with "../"
    // If the next word is NOT "ui", "layout", "importers", "features", "components",
    // then it needs an extra "../" prepended to it.
    
    const importRegex = /from\s+(["'])\.\.\/([^"']+)\1/g;
    content = content.replace(importRegex, (match, quote, p1) => {
      const topLevelFolder = p1.split('/')[0];
      if (['ui', 'layout', 'importers', 'features', 'components'].includes(topLevelFolder)) {
         return match; // Already fixed or points to another component
      }
      changed = true;
      return `from ${quote}../../${p1}${quote}`;
    });

    if (changed) {
      fs.writeFileSync(filePath, content);
      console.log(`Fixed imports in ${filePath}`);
    }
  });
});
