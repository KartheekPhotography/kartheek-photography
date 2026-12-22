/* Website mobile number: whatever the couple types or their phone autofills becomes the right 10-digit number.
   Run: node tests/mobile-number.test.js */
const assert = require('assert'); const P = require('../js/quote-pricing.js');
const ok = [['9876543210', '9876543210'], ['9187654321', '9187654321'], ['9198765432', '9198765432'], ['+91 87654 32109', '8765432109'], ['+91 91876 54321', '9187654321'],
  ['919876543210', '9876543210'], ['09876543210', '9876543210'], ['(98765)-43210', '9876543210'], ['091 98765 43210', '9876543210'], ['0091 98765 43210', '9876543210'], ['+91 0 98765 43210', '9876543210'], ['6300012345', '6300012345']];
for (const [typed, want] of ok) { assert.strictEqual(P.normalizeMobile(typed), want, typed); assert.ok(P.isMobile(typed), typed); }
for (const bad of ['98765 4321', '1234567890', '5876543210', '97 50 123 4567', '+1 415 555 0100', '98765432101', '']) assert.ok(!P.isMobile(bad), 'should fail: ' + bad);
const v = P.validate({ name: 'A', phone: '+44 7700 900123', city: 'Hyd', email: 'a@b.co' }, { wedding: {} });
assert.ok(v.some((e) => e.field === 'phone' && /Indian number/.test(e.msg) && /83749 67795/.test(e.msg)), 'helpful message for a foreign number');
console.log(`${ok.length} good numbers and 7 wrong ones checked. PASS`);
