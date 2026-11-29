import assert from 'node:assert/strict';
import { onRequestGet } from '../functions/api/crm-sync.js';

const request = (token = '') => new Request('https://example.test/api/crm-sync', {
  headers: token ? { Authorization: `Bearer ${token}` } : {}
});

async function run() {
  let response = await onRequestGet({ request: request('secret'), env: {} });
  assert.equal(response.status, 503, 'missing DB should be unavailable');

  response = await onRequestGet({ request: request(), env: { DB: {}, CRM_SYNC_TOKEN: 'secret' } });
  assert.equal(response.status, 401, 'missing token should be unauthorized');

  response = await onRequestGet({ request: request('wrong'), env: { DB: {}, CRM_SYNC_TOKEN: 'secret' } });
  assert.equal(response.status, 401, 'wrong token should be unauthorized');

  const results = {
    sessions: [{ session_id: 'session-1234', customer_name: 'Test', customer_phone: '9999999999', event_location: 'Hyderabad', first_seen_at: '2026-11-29 10:00:00', last_activity_at: '2026-11-29 10:00:00', quote_count: 1, build_count: 1, download_count: 0, inactivity_count: 0, quote_ids_json: '["quote-1"]' }],
    quotes: [{ id: 'quote-1', session_id: 'session-1234', customer_name: 'Test', customer_phone: '9999999999', event_location: 'Hyderabad', event_date: '2027-02-01', comments: 'Outdoor ceremony', revision: 1, status: 'generated', created_at: '2026-11-29 10:00:00', updated_at: '2026-11-29 10:00:00', expires_at: '2027-02-27 10:00:00', quote_json: '{"total":65000,"lines":[{"name":"Engagement"}]}' }],
    events: [{ id: 1, session_id: 'session-1234', quote_id: 'quote-1', event_type: 'build', revision: 1, amount: 65000, created_at: '2026-11-29 10:00:00' }]
  };
  const db = { prepare(sql) { return { all: async () => ({ results: sql.includes('quote_sessions') && sql.includes('FROM quote_session_events') ? results.events : sql.includes('FROM quote_sessions') ? results.sessions : results.quotes }) }; } };
  response = await onRequestGet({ request: request('secret'), env: { DB: db, CRM_SYNC_TOKEN: 'secret' } });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.sessions.length, 1);
  assert.equal(body.quotes[0].quote_total, 65000);
  assert.equal(body.quotes[0].items, 'Engagement');
  assert.equal(body.quotes[0].comments, 'Outdoor ceremony');
  assert.equal(body.events.length, 1);
  console.log('PASS CRM sync endpoint checks');
}

run().catch(error => { console.error(error); process.exitCode = 1; });
