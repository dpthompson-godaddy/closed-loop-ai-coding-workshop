# Tests

Write tests here using Node's built-in test runner.

```bash
npm test    # runs: node --test test/
```

Name test files `*.test.js`. Example:

```js
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

describe('incident transform', () => {
  it('normalizes severity strings to a consistent enum', () => {
    // What should "CRITICAL" vs "P1" vs "" map to?
    // Your decision — encode it here.
  });

  it('handles duplicate incidents from different sources', () => {
    // INC-001 and INC-012 are the same incident.
    // What should happen?
  });
});
```
