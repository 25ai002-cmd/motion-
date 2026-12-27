import test from 'node:test';
import assert from 'node:assert/strict';
import { today, monthRange, streak } from '../src/lib.js';
test('date follows India time', () => assert.equal(today(new Date('2026-12-31T19:00:00Z')), '2027-01-01'));
test('December ends in January', () => assert.equal(monthRange('2026-12').lt.toISOString().slice(0, 10), '2027-01-01'));
test('streak survives until today is over', () => assert.equal(streak(['2026-12-25', '2026-12-26'], '2026-12-27'), 2));
test('missed day resets streak', () => assert.equal(streak(['2026-12-24'], '2026-12-27'), 0));
