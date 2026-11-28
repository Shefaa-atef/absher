// Tests for the report-bill Edge Function helpers (they run under Node as well as Deno).
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { describe, it } from 'node:test';
import { clientIp, corsHeaders, hashKey, parseReport, responseFor } from '../functions/_shared/report.ts';

const billId = '0b6f4f5e-1c1a-4e5b-9a43-2b1f3f7c9d10';

describe('parseReport', () => {
  it('accepts a valid report and trims the note', () => {
    const parsed = parseReport({ billId: billId.toUpperCase(), type: 'partial', note: '  دفعت 5 دنانير  ', clientId: 'device-12345' });
    assert.deepEqual(parsed, { ok: true, value: { billId, type: 'partial', note: 'دفعت 5 دنانير', clientId: 'device-12345' } });
  });

  it('caps the note at 300 characters and drops empty notes', () => {
    assert.equal(parseReport({ billId, type: 'paid', note: 'x'.repeat(400), clientId: 'device-12345' }).value.note.length, 300);
    assert.equal(parseReport({ billId, type: 'paid', note: '   ', clientId: 'device-12345' }).value.note, null);
  });

  it('refuses bad input', () => {
    assert.equal(parseReport(null).error, 'invalid_body');
    assert.equal(parseReport({ billId: 'b1', type: 'paid', clientId: 'device-12345' }).error, 'invalid_bill');
    assert.equal(parseReport({ billId, type: 'spam', clientId: 'device-12345' }).error, 'invalid_type');
    assert.equal(parseReport({ billId, type: 'paid', clientId: 'short' }).error, 'invalid_client');
    assert.equal(parseReport({ billId, type: 'paid', clientId: 'device-12345', note: 5 }).error, 'invalid_note');
  });
});

describe('clientIp', () => {
  it('prefers the platform header, then the first forwarded address', () => {
    assert.equal(clientIp(new Headers({ 'cf-connecting-ip': '1.1.1.1', 'x-forwarded-for': '9.9.9.9' })), '1.1.1.1');
    assert.equal(clientIp(new Headers({ 'x-forwarded-for': ' 2.2.2.2 , 10.0.0.1' })), '2.2.2.2');
    assert.equal(clientIp(new Headers()), 'unknown');
  });
});

describe('hashKey', () => {
  it('matches the old Express hash, so the same salt keeps duplicate checks working', async () => {
    const expected = createHash('sha256').update('salt:client:abc').digest('hex');
    assert.equal(await hashKey('salt', 'client:abc'), expected);
  });
});

describe('corsHeaders', () => {
  it('allows any origin when none are configured, otherwise only listed ones', () => {
    assert.equal(corsHeaders('https://x.test', [])['Access-Control-Allow-Origin'], '*');
    assert.equal(corsHeaders('https://b.test', ['https://a.test', 'https://b.test'])['Access-Control-Allow-Origin'], 'https://b.test');
    assert.equal(corsHeaders('https://evil.test', ['https://a.test'])['Access-Control-Allow-Origin'], 'https://a.test');
  });
});

describe('responseFor', () => {
  it('maps database outcomes to HTTP statuses', () => {
    assert.equal(responseFor({ result: 'ok' }).status, 201);
    assert.equal(responseFor({ result: 'duplicate' }).status, 409);
    assert.deepEqual(responseFor({ result: 'rate', max: 5, windowMinutes: 10 }), { status: 429, body: { result: 'rate', max: 5, windowMinutes: 10 } });
    assert.equal(responseFor({ result: 'not_found' }).status, 404);
    assert.equal(responseFor(null).status, 500);
  });
});
