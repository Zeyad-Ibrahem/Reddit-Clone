import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkFiles } from './files.js';

const MB = 1024 * 1024;
const file = (name, type, size) => ({ name, type, size });

test('JPG, PNG, MP4 and MOV files within their limits are accepted', () => {
  const files = [file('a.jpg', 'image/jpeg', MB), file('b.png', 'image/png', MB), file('c.mp4', 'video/mp4', 40 * MB), file('d.mov', 'video/quicktime', MB)];
  assert.deepEqual(checkFiles(files), { accepted: files, problems: [] });
});

test('other formats are rejected with a reason', () => {
  const gif = file('cat.gif', 'image/gif', MB);
  assert.deepEqual(checkFiles([gif]), { accepted: [], problems: ['cat.gif is not a JPG, PNG, MP4 or MOV file'] });
});

test('images over 10 MB and videos over 50 MB are rejected with a reason', () => {
  const result = checkFiles([file('big.png', 'image/png', 11 * MB), file('long.mp4', 'video/mp4', 51 * MB)]);
  assert.deepEqual(result.problems, ['big.png is larger than 10 MB', 'long.mp4 is larger than 50 MB']);
  assert.deepEqual(result.accepted, []);
});
