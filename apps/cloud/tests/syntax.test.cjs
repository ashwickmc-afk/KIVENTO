const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Regression: a malformed csvCell regex once prevented the Cloud app from parsing.
for (const rel of ['../index.html', '../../local/index.html']) {
  test(\`inline scripts in \${rel} parse\`, () => {
    const html = fs.readFileSync(path.join(__dirname, rel), 'utf8');
    const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)];
    assert.ok(scripts.length > 0, 'expected at least one inline script');
    scripts.forEach((m, i) => assert.doesNotThrow(() => new vm.Script(m[1]), \`inline script \${i} should parse\`));
  });
}

test('Cloud csvCell neutralizes spreadsheet formula prefixes', () => {
  const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
  const m = html.match(/function csvCell\(v\)\{[^}]*\}/);
  assert.ok(m, 'csvCell function should be present');
  const csvCell = new Function(\`\${m[0]}; return csvCell;\`)();

  for (const formula of ['=SUM(A1)', '+91 98765', '-1+2', '@SUM(A1)', '  =1+1', '\t+1+1', '\n@SUM(A1)']) {
    assert.equal(csvCell(formula), '"' + "'" + formula.replace(/"/g, '""') + '"', \`should neutralize \${JSON.stringify(formula)}\`);
  }
  assert.equal(csvCell('Asha'), '"Asha"');
  assert.equal(csvCell('A,sha'), '"A,sha"');
  assert.equal(csvCell('She said "hi"'), '"She said ""hi"""');
});
