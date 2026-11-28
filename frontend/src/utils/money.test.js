import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { filsToInput, formatAmount, MAX_AMOUNT_FILS, parseJodToFils } from './money.js';

describe('parseJodToFils', () => {
  it('converts exactly, up to three decimals', () => {
    assert.equal(parseJodToFils('1.234'), 1234);
    assert.equal(parseJodToFils('42.8'), 42800);
    assert.equal(parseJodToFils('42.80'), 42800);
    assert.equal(parseJodToFils('0.001'), 1);
    assert.equal(parseJodToFils('18.35'), 18350);
    assert.equal(parseJodToFils(' 7 '), 7000);
  });

  it('reads Arabic digits and separators', () => {
    assert.equal(parseJodToFils('١٢٫٥'), 12500);
    assert.equal(parseJodToFils('۱۲۳'), 123000);
    assert.equal(parseJodToFils('1,250.750'), 1250750);
  });

  it('keeps the 5,000 JOD limit and refuses zero, negatives and extra decimals', () => {
    assert.equal(parseJodToFils('5000'), MAX_AMOUNT_FILS);
    assert.equal(parseJodToFils('5000.001'), null);
    assert.equal(parseJodToFils('0'), null);
    assert.equal(parseJodToFils('0.000'), null);
    assert.equal(parseJodToFils('-3'), null);
    assert.equal(parseJodToFils('1.2345'), null);
    assert.equal(parseJodToFils('abc'), null);
    assert.equal(parseJodToFils(''), null);
    assert.equal(parseJodToFils('1e3'), null);
  });
});

describe('filsToInput and formatAmount', () => {
  it('round-trips through the input field', () => {
    for (const fils of [1, 1234, 42800, 5000, 1250750, MAX_AMOUNT_FILS]) assert.equal(parseJodToFils(filsToInput(fils)), fils);
    assert.equal(filsToInput(42800), '42.8');
    assert.equal(filsToInput(5000), '5');
  });

  it('shows two decimals, or three when the amount needs them', () => {
    assert.equal(formatAmount(42800), '42.80');
    assert.equal(formatAmount(1234), '1.234');
    assert.equal(formatAmount(1250750), '1,250.75');
    assert.equal(formatAmount(undefined), '0.00');
  });
});
