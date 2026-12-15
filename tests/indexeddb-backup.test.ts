import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateId,
  parseAndValidateCrmBackup,
} from '../src/lib/crmIndexedDb.ts';

test('generateId produces unique prefixed identifiers', () => {
  const ids = new Set(Array.from({ length: 50 }, () => generateId('cust')));
  assert.equal(ids.size, 50);
  for (const id of ids) {
    assert.ok(id.startsWith('cust-'));
  }
});

test('parseAndValidateCrmBackup rejects invalid JSON and malformed structures safely', () => {
  const badJson = parseAndValidateCrmBackup('{not-valid-json');
  assert.equal(badJson.ok, false);

  const nonObject = parseAndValidateCrmBackup('["array"]');
  assert.equal(nonObject.ok, false);

  const missingArrays = parseAndValidateCrmBackup(JSON.stringify({ data: { industries: [] } }));
  assert.equal(missingArrays.ok, false);

  const emptyIndustries = parseAndValidateCrmBackup(
    JSON.stringify({
      app: 'customer-relationship-manager',
      schemaVersion: 1,
      data: { industries: [], customers: [], leads: [] },
    })
  );
  assert.equal(emptyIndustries.ok, false);
});

test('parseAndValidateCrmBackup validates, sanitizes corrupted entries, and preserves relationships', () => {
  const backupJson = JSON.stringify({
    app: 'customer-relationship-manager',
    schemaVersion: 1,
    exportedAt: '2026-12-15T12:00:00.000Z',
    data: {
      industries: [
        {
          id: 'ind-it',
          name: 'Information Technology',
          shortName: 'IT',
          description: 'Software services',
          icon: 'server',
          accentHex: '#0D1B2A',
          pipelineStages: ['Discovery', 'Proposal', 'Closed Won'],
          customFields: [],
          moduleTitle: 'Apps',
          moduleSubtitle: 'Client apps',
          moduleColumns: ['App', 'Customer', 'Seats', 'Status'],
          moduleItems: [],
          workflows: [],
        },
        null, // corrupted entry should be skipped cleanly
      ],
      customers: [
        {
          id: 'cust-1',
          name: 'TechNova Solutions',
          industry: 'ind-it',
          tier: 'Enterprise',
          status: 'Active',
          primaryContact: 'Arjun Kumar',
          email: 'arjun@technova.example',
          phone: '9876543210',
          location: 'Bengaluru',
          annualValue: 650000,
          owner: 'Aarav Sharma',
          createdAt: '2026-12-15',
          customFields: {},
        },
      ],
      leads: [
        {
          id: 'lead-1',
          company: 'TechNova Expansion',
          contactName: 'Arjun Kumar',
          email: 'arjun@technova.example',
          phone: '9876543210',
          industry: 'ind-it',
          customerId: 'cust-1',
          customerName: 'TechNova Solutions',
          source: 'Referral',
          status: 'Qualified',
          estimatedValue: 250000,
          owner: 'Aarav Sharma',
          createdAt: '2026-12-15',
          notes: 'Follow up',
          customFields: {},
        },
      ],
      employees: [
        {
          id: 'emp-1',
          name: 'Karan Verma',
          email: 'KARAN@company.in',
          role: 'EMPLOYEE',
          status: 'Active',
        },
      ],
    },
  });

  const parsed = parseAndValidateCrmBackup(backupJson);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;

  assert.equal(parsed.summary.counts.industries, 1);
  assert.equal(parsed.summary.counts.customers, 1);
  assert.equal(parsed.summary.counts.leads, 1);
  assert.equal(parsed.payload.data.customers[0].industry, 'ind-it');
  assert.equal(parsed.payload.data.leads[0].customerId, 'cust-1');
  // Ensures at least one active Admin fallback is present and emails normalized
  assert.equal(parsed.payload.data.employees.some((e) => e.role === 'ADMIN' && e.status === 'Active'), true);
  assert.equal(parsed.payload.data.employees.some((e) => e.email === 'karan@company.in'), true);
});
