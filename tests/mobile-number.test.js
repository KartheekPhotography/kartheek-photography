/* Website mobile number: whatever the couple types or their phone autofills becomes the right 10-digit number.
   Run: node tests/mobile-number.test.js */
const assert = require('assert'); const P = require('../js/quote-pricing.js');
const ok = [['9876543210', '9876543210'], ['9187654321', '9187654321'], ['9198765432', '9198765432'], ['+91 87654 32109', '8765432109'], ['+91 91876 54321', '9187654321'],
  ['919876543210', '9876543210'], ['09876543210', '9876543210'], ['(98765)-43210', '9876543210'], ['091 98765 43210', '9876543210'], ['0091 98765 43210', '9876543210'], ['+91 0 98765 43210', '9876543210'], ['6300012345', '6300012345']];
for (const [typed, want] of ok) { assert.strictEqual(P.normalizeMobile(typed), want, typed); assert.ok(P.isMobile(typed), typed); }
for (const bad of ['98765 4321', '1234567890', '5876543210', '97 50 123 4567', '1 617 513 6465', '98765432101', '+1 617', '+0 1234 5678', '']) assert.ok(!P.isMobile(bad), 'should fail: ' + bad);
/* other countries (Dec 2026): + or 00 and the country code */
for (const [typed, want] of [['+1 (617) 513-6465', '+16175136465'], ['001 617 513 6465', '+16175136465'], ['+44 7700 900123', '+447700900123'], ['+971 50 123 4567', '+971501234567'], ['+91 98765 43210', '9876543210'], ['0091 98765 43210', '9876543210']]) { assert.strictEqual(P.normalizeMobile(typed), want, typed); assert.ok(P.isMobile(typed), typed); }
let v = P.validate({ name: 'A', phone: '+1 617', city: 'Hyd', email: 'a@b.co' }, { wedding: {} });
assert.ok(v.some((e) => e.field === 'phone' && /country code/.test(e.msg)), 'short foreign number: country-code message');
v = P.validate({ name: 'A', phone: '12345', city: 'Hyd', email: 'a@b.co' }, { wedding: {} });
assert.ok(v.some((e) => e.field === 'phone' && /10 digits for India/.test(e.msg) && /\+ and your country code/.test(e.msg)), 'short Indian number: helpful message');
v = P.validate({ name: 'A', phone: '+1 (617) 513-6465', city: 'Hyd', email: 'a@b.co' }, { wedding: {} });
assert.ok(!v.some((e) => e.field === 'phone'), 'US number accepted');
/* the server uses the same rule (functions/_lib/phone.js) */
import('../functions/_lib/phone.js').then(({ cleanPhone, phoneValid }) => {
  for (const x of ['9876543210', '+91 98765 43210', '919876543210', '09876543210', '0091 98765 43210', '+91 0 98765 43210', '+1 (617) 513-6465', '001 617 513 6465', '+44 7700 900123', '98765 4321', '+1 617', '1 617 513 6465', '9187654321'])
    { assert.strictEqual(cleanPhone(x), P.normalizeMobile(x), 'same result on website and server: ' + x); assert.strictEqual(phoneValid(x), P.isMobile(x), 'same verdict: ' + x); }
  console.log(`${ok.length} Indian, 6 foreign and 9 wrong numbers checked; website and server agree. PASS`);
});
