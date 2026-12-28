import { expect, test } from 'vitest';
import { findLeaks } from '../../scripts/leaks.ts';
const list = ['10.20.30.', 'Example Telecom', 'srv-door'];

test('finds real details however they are written', () => {
  for (const text of ['ssh 10.20.30.7', '10.20.<b>30</b>.7', '10\\.20\\.30\\.7', '10[.]20[.]30[.]7', 'by EXAMPLE\n telecom', 'example&nbsp;telecom', '**srv-door**'])
    expect(findLeaks(text, list), text).toHaveLength(1);
});
test('leaves textbook addresses and longer numbers alone', () => {
  for (const text of ['192.168.1.1/24', '172.16.0.0', '110.20.30.7', 'srv-doors', 'an example of telecom']) expect(findLeaks(text, list), text).toEqual([]);
});
test('an allowed address passes, but not a longer one or its neighbours', () => {
  const some = [...list, '!10.20.30.5'];
  for (const text of ['such as 10.20.30.5.', '10.20.30.5/24', '10.20.<b>30</b>.5']) expect(findLeaks(text, some), text).toEqual([]);
  for (const text of ['10.20.30.50', '10.20.30.6', '10.20.30.5 and 10.20.30.7']) expect(findLeaks(text, some), text).toHaveLength(1);
});
test('never repeats the detail', () => expect(findLeaks('10.20.30.7', list).join()).toBe('entry 1 of .leak-denylist'));
test('finds keys without a list', () => {
  expect(findLeaks('-----BEGIN OPENSSH PRIVATE KEY-----', [])).toEqual(['private key']);
  expect(findLeaks('https://discord.com/api/webhooks/123/abc', [])).toEqual(['Discord webhook']);
});
