import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));

function walk(directory, files = []) {
  for (const entry of readdirSync(directory)) {
    if (entry === 'node_modules' || entry === '.git') continue;
    const full = join(directory, entry);
    if (statSync(full).isDirectory()) walk(full, files);
    else files.push(full);
  }
  return files;
}

const allFiles = walk(root);
const vendorRoot = join(root, 'vendor');
const isVendor = (file) => file.startsWith(vendorRoot);
const projectJs = allFiles.filter((file) => /\.js$|\.mjs$/.test(file) && !isVendor(file));
const jsFiles = allFiles.filter((file) => /\.js$|\.mjs$/.test(file));
const cssFiles = allFiles.filter((file) => file.endsWith('.css'));
const failures = [];
const warnings = [];

for (const file of projectJs) {
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (error) {
    failures.push(`syntax: ${relative(file)}\n${error.stderr.toString().split('\n').slice(0, 6).join('\n')}`);
  }
}

function relative(file) {
  return file.slice(root.length + 1).replace(/\\/g, '/');
}

function bareSpecifier(specifier) {
  if (specifier.startsWith('node:')) return undefined;
  if (specifier.startsWith('three/addons/')) {
    return join(root, 'vendor/three/addons', withExtension(specifier.slice('three/addons/'.length)));
  }
  if (specifier === 'three') return join(root, 'vendor/three/three.module.js');
  return null;
}

function withExtension(specifier) {
  return specifier.endsWith('.js') ? specifier : `${specifier}.js`;
}

function resolvedSpecifier(fromFile, specifier) {
  if (specifier.startsWith('.') || specifier.startsWith('/')) {
    const base = specifier.startsWith('/') ? resolve(root, specifier.slice(1)) : resolve(fromFile, '..', specifier);
    if (existsSync(base)) return base;
    if (existsSync(`${base}.js`)) return `${base}.js`;
    if (existsSync(join(base, 'index.js'))) return join(base, 'index.js');
    return null;
  }
  const bare = bareSpecifier(specifier);
  if (!bare) return undefined;
  return existsSync(bare) ? bare : null;
}

const imported = new Set();
const entryPoints = [join(root, 'src/main.js'), join(root, 'server.mjs')];

for (const entry of entryPoints) {
  if (!existsSync(entry)) {
    failures.push(`entry missing: ${relative(entry)}`);
    continue;
  }
  const queue = [entry];
  while (queue.length) {
    const file = queue.shift();
    if (imported.has(file)) continue;
    imported.add(file);
    if (!/\.(js|mjs)$/.test(file)) continue;
    const source = readFileSync(file, 'utf8');
    const specifiers = [...source.matchAll(/(?:^|\n)\s*(?:import|export)[^;'"]*?from\s*['"]([^'"]+)['"]/g),
      ...source.matchAll(/import\(\s*['"]([^'"]+)['"]\s*\)/g)];
    for (const match of specifiers) {
      const target = resolvedSpecifier(file, match[1]);
      if (target === null) failures.push(`unresolved import in ${relative(file)} → ${match[1]}`);
      else if (target) queue.push(target);
    }
  }
}

const scriptsRoot = join(root, 'scripts');
const orphans = projectJs.filter((file) => !imported.has(file) && !file.startsWith(scriptsRoot));
for (const orphan of orphans) warnings.push(`not reachable from src/main.js: ${relative(orphan)}`);

for (const file of cssFiles) {
  const source = readFileSync(file, 'utf8');
  const customProperties = [...source.matchAll(/(--[a-z0-9-]+)\s*:/gi)].map((match) => match[1]);
  if (customProperties.length) failures.push(`${relative(file)} defines CSS custom properties: ${customProperties.join(', ')}`);
  if (/var\(/.test(source)) failures.push(`${relative(file)} uses var()`);
  if (/\/\*|^\s*\/\//.test(source)) warnings.push(`${relative(file)} contains comments`);
}

for (const file of projectJs) {
  const source = readFileSync(file, 'utf8');
  const commentLines = source.split('\n').filter((line) => /^\s*(\/\/|\/\*|\*)/.test(line));
  if (commentLines.length) failures.push(`${relative(file)} contains ${commentLines.length} comment line(s)`);
}

const html = readFileSync(join(root, 'index.html'), 'utf8');
for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
  const asset = match[1];
  if (/^(https?:)?\/\//.test(asset) || asset.startsWith('data:')) continue;
  if (!existsSync(resolve(root, asset))) failures.push(`index.html references missing file: ${asset}`);
}

for (const map of [...html.matchAll(/"(\.\/[^"]+)"/g)]) {
  if (!existsSync(resolve(root, map[1]))) failures.push(`importmap target missing: ${map[1]}`);
}

const fontLinks = [...html.matchAll(/"(https:\/\/fonts\.googleapis\.com\/css2[^"]*)"/g)].map((match) => match[1]);
if (!fontLinks.length) failures.push('index.html has no Google Fonts css2 link');
for (const link of fontLinks) {
  const missing = ['Cairo', 'Inter', 'JetBrains+Mono'].filter((family) => !link.includes(family));
  if (missing.length) failures.push(`font link missing families: ${missing.join(', ')}`);
}

const content = readFileSync(join(root, 'src/data/content.js'), 'utf8');
if (!content.includes('إعداد: م. خلود حسين')) failures.push('footer credit string missing from content.js');

for (const match of content.matchAll(/src:\s*'([^']+)'/g)) {
  if (!existsSync(resolve(root, match[1]))) warnings.push(`reference photo not in repo yet: ${match[1]}`);
}

console.log(`checked ${jsFiles.length} modules, ${cssFiles.length} stylesheets, ${allFiles.length} files`);
for (const warning of warnings) console.log(`  warn  ${warning}`);
for (const failure of failures) console.error(`  FAIL  ${failure}`);
if (failures.length) {
  console.error(`\n${failures.length} problem(s) found`);
  process.exit(1);
}
console.log('\nOK — syntax, import graph, no CSS variables, no comments, assets present');
