import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildInstagramUrl,
  buildTelUrl,
  buildWhatsAppUrl,
  evaluateRateLimit,
  isSafeAssetUrl,
  moveItemByIndex,
  sanitizeHttpUrl,
  validateAdminSetupInput,
  validateInquiryInput,
} from './validation';

test('sanitizeHttpUrl allows safe URLs and blocks javascript/data URIs', () => {
  assert.equal(sanitizeHttpUrl('https://nexorakoppa.in'), 'https://nexorakoppa.in/');
  assert.equal(sanitizeHttpUrl('nexorakoppa.in'), 'https://nexorakoppa.in');
  assert.equal(sanitizeHttpUrl('#contact'), '#contact');
  assert.equal(sanitizeHttpUrl('/uploads/demo.png'), '/uploads/demo.png');
  assert.equal(sanitizeHttpUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeHttpUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeHttpUrl('//evil.com'), '');
});

test('isSafeAssetUrl validates internal assets and blocks traversal', () => {
  assert.equal(isSafeAssetUrl('/uploads/logo.png'), true);
  assert.equal(isSafeAssetUrl('/src/assets/images/hero.jpg'), true);
  assert.equal(isSafeAssetUrl('/assets/aistudio/WhatsApp_Image_2026-12-07_at_6.01.22_PM_2f091f81.jpeg'), true);
  assert.equal(isSafeAssetUrl('/uploads/../secret.txt'), false);
  assert.equal(isSafeAssetUrl('javascript:alert(1)'), false);
});

test('WhatsApp, tel, and Instagram builders format Koppa business numbers properly', () => {
  assert.equal(
    buildWhatsAppUrl('9481033743', 'Hello Nexora'),
    'https://wa.me/919481033743?text=Hello%20Nexora'
  );
  assert.equal(buildTelUrl('9481033743'), 'tel:+919481033743');
  assert.equal(
    buildInstagramUrl('nexora_technologies_koppa'),
    'https://www.instagram.com/nexora_technologies_koppa'
  );
});

test('validateInquiryInput rejects invalid fields and accepts valid leads', () => {
  const bad = validateInquiryInput({ name: 'A', phone: '123', service: '', message: 'hi' });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.name);
  assert.ok(bad.errors.phone);
  assert.ok(bad.errors.service);
  assert.ok(bad.errors.message);

  const good = validateInquiryInput({
    name: 'Ramesh Rao',
    phone: '9481033743',
    service: 'Business Website Development',
    message: 'Need a modern website for our business in Koppa.',
  });
  assert.equal(good.valid, true);
});

test('validateAdminSetupInput enforces nexora username and password confirmation', () => {
  assert.equal(validateAdminSetupInput('admin', 'secret123', 'secret123').valid, false);
  assert.equal(validateAdminSetupInput('nexora', 'short', 'short').valid, false);
  assert.equal(validateAdminSetupInput('nexora', 'secret123', 'mismatch').valid, false);
  assert.equal(validateAdminSetupInput('nexora', 'Nexora@2026', 'Nexora@2026').valid, true);
});

test('moveItemByIndex reorders items safely without mutating source array', () => {
  const src = ['a', 'b', 'c'];
  assert.deepEqual(moveItemByIndex(src, 1, 'up'), ['b', 'a', 'c']);
  assert.deepEqual(moveItemByIndex(src, 1, 'down'), ['a', 'c', 'b']);
  assert.deepEqual(moveItemByIndex(src, 0, 'up'), ['a', 'b', 'c']);
  assert.deepEqual(src, ['a', 'b', 'c']);
});

test('evaluateRateLimit enforces max attempts within window and resets after expiry', () => {
  const now = 1000;
  const r1 = evaluateRateLimit(undefined, now, 2, 10000);
  assert.equal(r1.allowed, true);
  const r2 = evaluateRateLimit(r1.nextEntry, now + 100, 2, 10000);
  assert.equal(r2.allowed, true);
  const r3 = evaluateRateLimit(r2.nextEntry, now + 200, 2, 10000);
  assert.equal(r3.allowed, false);
  assert.equal(r3.retryAfterSec, 10);
  const r4 = evaluateRateLimit(r3.nextEntry, now + 11000, 2, 10000);
  assert.equal(r4.allowed, true);
});
