const fs = require('fs');
const path = require('path');

const srcDir = '/home/soggyfries/Projects/hify/desktop-app/src';

const mappings = {
  'BlankPage': 'ui',
  'CollectionButtons': 'ui',
  'LoginGlobe': 'ui',
  'Layout': 'layout',
  'SubPageGrid': 'layout',
  'OverviewHero': 'layout',
  'FormationPlanImporter': 'importers',
  'PersonnelImporter': 'importers',
  'RecurringProgramsImporter': 'importers',
  'TeachersImporter': 'importers',
  'AddDepartmentDialog': 'features'
};

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) {
      results = results.concat(walk(file));
    } else if (file.endsWith('.tsx') || file.endsWith('.ts')) {
      results.push(file);
    }
  });
  return results;
}

const files = walk(srcDir);

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let changed = false;

  for (const [comp, folder] of Object.entries(mappings)) {
    // Normal imports from outside components dir
    const regex = new RegExp(`from\\s+(["'])(.*?)components\\/${comp}\\1`, 'g');
    if (regex.test(content)) {
      content = content.replace(regex, `from $1$2components/${folder}/${comp}$1`);
      changed = true;
    }

    // Relative imports inside components dir (e.g., from "./CollectionButtons")
    // Wait, since they were all in `components/`, they used `./Comp` to import each other.
    // If the file is inside `components/ui` and imports another `components/ui`, it's still `./Comp`
    // If the file is inside `components/importers` and imports `components/ui`, it becomes `../ui/Comp`
    const relativeRegex = new RegExp(`from\\s+(["'])\\.\\/${comp}\\1`, 'g');
    if (relativeRegex.test(content)) {
      if (file.includes('/components/')) {
        const currentFolder = path.basename(path.dirname(file));
        if (currentFolder === folder) {
           // Both in same new folder, leave as ./Comp
        } else if (['ui', 'layout', 'importers', 'features'].includes(currentFolder)) {
           // Different subfolders
           content = content.replace(relativeRegex, `from $1../${folder}/${comp}$1`);
           changed = true;
        } else {
           // Not in a subfolder, maybe in root of components (which shouldn't happen, but just in case)
           content = content.replace(relativeRegex, `from $1./${folder}/${comp}$1`);
           changed = true;
        }
      }
    }
  }

  if (changed) {
    fs.writeFileSync(file, content);
    console.log(`Updated ${file}`);
  }
});
