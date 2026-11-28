import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { checkBillInput, hasLongNumber } from './billInput.js';

const valid = { billerName: 'مياهنا', reference: '0412 7783 19', amountFils: 18350, bio: 'أم تعيل أسرتها', story: '', category: 'water', dueDate: '2026-12-13' };

describe('hasLongNumber', () => {
  it('finds phone and ID numbers, also split or in Arabic digits', () => {
    assert.equal(hasLongNumber('اتصلوا على 0791234567'), true);
    assert.equal(hasLongNumber('079 123 4567'), true);
    assert.equal(hasLongNumber('079-123-4567'), true);
    assert.equal(hasLongNumber('٠٧٩١٢٣٤٥٦٧'), true);
    assert.equal(hasLongNumber('رقمي الوطني 9851234567'), true);
  });

  it('leaves ordinary numbers alone', () => {
    assert.equal(hasLongNumber('دفعت 10 دنانير من أصل 50'), false);
    assert.equal(hasLongNumber('أب لأربعة أطفال منذ 2019'), false);
    assert.equal(hasLongNumber(null), false);
  });
});

describe('checkBillInput', () => {
  it('accepts a complete bill', () => {
    assert.equal(checkBillInput(valid), null);
    assert.equal(checkBillInput({ ...valid, dueDate: '' }), null);
  });

  it('names the first problem', () => {
    assert.equal(checkBillInput({ ...valid, billerName: 'x' }), 'bill.invalid.biller');
    assert.equal(checkBillInput({ ...valid, reference: 'ab12' }), 'bill.invalid.reference');
    assert.equal(checkBillInput({ ...valid, amountFils: 0 }), 'bill.invalid.amount');
    assert.equal(checkBillInput({ ...valid, amountFils: 12.5 }), 'bill.invalid.amount');
    assert.equal(checkBillInput({ ...valid, amountFils: 5_000_001 }), 'bill.invalid.amount');
    assert.equal(checkBillInput({ ...valid, bio: 'ab' }), 'bill.invalid.bio');
    assert.equal(checkBillInput({ ...valid, story: 'كلموني على 0791234567' }), 'bill.invalid.personal_number');
    assert.equal(checkBillInput({ ...valid, category: 'loans' }), 'bill.invalid.category');
    assert.equal(checkBillInput({ ...valid, dueDate: '2026-02-31' }), 'bill.invalid.due_date');
  });
});
