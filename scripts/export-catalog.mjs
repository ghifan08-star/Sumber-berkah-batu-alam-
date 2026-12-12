import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const directory = 'src/data/categories';
const products = [];
for (const file of fs.readdirSync(directory).filter(name => name.endsWith('.ts'))) {
  const source = ts.createSourceFile(file, fs.readFileSync(path.join(directory, file), 'utf8'), ts.ScriptTarget.Latest, true);
  function visit(node) {
    if (ts.isObjectLiteralExpression(node)) {
      const fields = {};
      for (const prop of node.properties) {
        if (!ts.isPropertyAssignment(prop)) continue;
        const key = prop.name.getText(source);
        const value = prop.initializer;
        if (ts.isStringLiteral(value)) fields[key] = value.text;
        else if (ts.isNumericLiteral(value)) fields[key] = Number(value.text);
        else if (value.kind === ts.SyntaxKind.TrueKeyword) fields[key] = true;
        else if (value.kind === ts.SyntaxKind.FalseKeyword) fields[key] = false;
      }
      if (typeof fields.id === 'number' && typeof fields.name === 'string' && typeof fields.category === 'string') {
        products.push({
          id: fields.id, name: fields.name, category: fields.category,
          price: fields.price, unit: fields.category === 'Koral & Taman' ? 'kg' : 'm²',
        });
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
}
products.sort((a, b) => a.id - b.id);
if (new Set(products.map(product => product.id)).size !== products.length) {
  const counts = new Map();
  for (const product of products) counts.set(product.id, [...(counts.get(product.id) || []), product.name]);
  throw new Error('ID produk duplikat: ' + JSON.stringify([...counts].filter(([, names]) => names.length > 1)));
}
fs.mkdirSync('backend', { recursive: true });
fs.writeFileSync('backend/catalog.json', JSON.stringify(products, null, 2) + '\n');
console.log(`Exported ${products.length} products`);
