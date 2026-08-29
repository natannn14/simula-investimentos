const fs = require('fs');
const path = require('path');

const replacements = {
  'bg-background': 'bg-[var(--color-card-light)] dark:bg-[var(--color-card-dark)]',
  'border-input': 'border-[var(--color-border-light)] dark:border-[var(--color-border-dark)]',
  'border-border': 'border-[var(--color-border-light)] dark:border-[var(--color-border-dark)]',
  'text-foreground': 'text-[var(--color-text-primary)] dark:text-[var(--color-text-dark-primary)]',
  'text-muted-foreground': 'text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]',
  'ring-ring': 'ring-[var(--color-primary)] dark:ring-[var(--color-primary-light)]',
  'ring-offset-background': 'ring-offset-[var(--color-surface-light)] dark:ring-offset-[var(--color-surface-dark)]',
  'bg-accent': 'bg-[var(--color-surface-light)] dark:bg-[var(--color-surface-dark)]',
  'text-accent-foreground': 'text-[var(--color-text-primary)] dark:text-[var(--color-text-dark-primary)]'
};

function walkDir(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) {
      results = results.concat(walkDir(file));
    } else {
      if (file.endsWith('.tsx') || file.endsWith('.ts')) {
        results.push(file);
      }
    }
  });
  return results;
}

const files = walkDir('src/components');

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let changed = false;
  
  for (const [key, value] of Object.entries(replacements)) {
    const regex = new RegExp(`\\b${key}\\b`, 'g');
    if (regex.test(content)) {
      content = content.replace(regex, value);
      changed = true;
    }
  }
  
  if (changed) {
    fs.writeFileSync(file, content, 'utf8');
    console.log(`Updated ${file}`);
  }
});
