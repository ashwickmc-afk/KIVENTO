import test from 'node:test';
import assert from 'node:assert/strict';
import { Reporter } from './reporter.js';

test('Reporter.escapeHtml encodes HTML metacharacters', () => {
  const reporter = new Reporter({});
  assert.equal(
    reporter.escapeHtml(`<script>alert("x") & 'y'</script>`),
    '&lt;script&gt;alert(&quot;x&quot;) &amp; &#039;y&#039;&lt;/script&gt;'
  );
});

test('Reporter.escapeHtml safely handles empty and non-string values', () => {
  const reporter = new Reporter({});
  assert.equal(reporter.escapeHtml(''), '');
  assert.equal(reporter.escapeHtml(123), '123');
});
