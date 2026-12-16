/**
 * Validates syntax of all runtime JavaScript files across the CloudBook monorepo.
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const REPO_ROOT = path.resolve(__dirname, '..');
const TARGET_DIRS = [
  path.join(REPO_ROOT, 'server.js'),
  path.join(REPO_ROOT, 'apps', 'web'),
  path.join(REPO_ROOT, 'packages')
];

function collectJsFiles(entry, out = []) {
  if (!fs.existsSync(entry)) return out;
  const stat = fs.statSync(entry);
  if (stat.isFile()) {
    if (entry.endsWith('.js')) out.push(entry);
    return out;
  }
  for (const name of fs.readdirSync(entry)) {
    if (name === 'node_modules') continue;
    collectJsFiles(path.join(entry, name), out);
  }
  return out;
}

const files = TARGET_DIRS.flatMap((dir) => collectJsFiles(dir));
for (const file of files) {
  execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
}

console.log(`SYNTAX_OK (${files.length} files checked)`);
