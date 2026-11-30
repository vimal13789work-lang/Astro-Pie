/**
 * Firestore Security Rules Verification Specification (Dirty Dozen Suite)
 * Run with Firebase Emulator Suite & @firebase/rules-unit-testing when testing locally.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED' | 'ALLOWED';
}

export const DIRTY_DOZEN_PAYLOADS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated vault read',
    operation: 'get',
    path: '/users/user_a/vaults/main',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-user vault read',
    operation: 'get',
    path: '/users/user_a/vaults/main',
    auth: { uid: 'user_b', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Collection list scraping on users',
    operation: 'list',
    path: '/users',
    auth: { uid: 'user_a', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Unverified email account write',
    operation: 'create',
    path: '/users/user_a',
    auth: { uid: 'user_a', email_verified: false },
    payload: {
      ownerId: 'user_a',
      displayName: 'Test',
      languageMode: 'hi',
      themeMode: 'light',
      schemaVersion: 1,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Identity spoofing ownerId mismatch',
    operation: 'create',
    path: '/users/user_a',
    auth: { uid: 'user_a', email_verified: true },
    payload: {
      ownerId: 'user_b',
      displayName: 'Spoofer',
      languageMode: 'hi',
      themeMode: 'light',
      schemaVersion: 1,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Shadow field injection on account create',
    operation: 'create',
    path: '/users/user_a',
    auth: { uid: 'user_a', email_verified: true },
    payload: {
      ownerId: 'user_a',
      displayName: 'Test',
      languageMode: 'hi',
      themeMode: 'light',
      schemaVersion: 1,
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Orphaned vault creation without parent user account',
    operation: 'create',
    path: '/users/user_orphan/vaults/main',
    auth: { uid: 'user_orphan', email_verified: true },
    payload: {
      ownerId: 'user_orphan',
      vaultVersion: 1,
      deviceLabel: 'Web',
      activeProfileId: '',
      preferences: {},
      profiles: [],
      partnerProfiles: [],
      sadhanaData: {},
      journalEntries: [],
      dashaReflections: [],
      customVrats: [],
      babyNameShortlist: [],
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'ID poisoning with invalid characters',
    operation: 'create',
    path: '/users/user_a/vaults/invalid$vault..id',
    auth: { uid: 'user_a', email_verified: true },
    payload: { ownerId: 'user_a', vaultVersion: 1 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Client-forged createdAt timestamp',
    operation: 'create',
    path: '/users/user_a/vaults/main',
    auth: { uid: 'user_a', email_verified: true },
    payload: {
      ownerId: 'user_a',
      vaultVersion: 1,
      deviceLabel: 'Web',
      activeProfileId: '',
      preferences: {},
      profiles: [],
      partnerProfiles: [],
      sadhanaData: {},
      journalEntries: [],
      dashaReflections: [],
      customVrats: [],
      babyNameShortlist: [],
      createdAt: '2020-01-01T00:00:00Z',
      updatedAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Immutable ownerId mutation on update',
    operation: 'update',
    path: '/users/user_a/vaults/main',
    auth: { uid: 'user_a', email_verified: true },
    payload: { ownerId: 'user_b' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Array overflow and value poisoning on update',
    operation: 'update',
    path: '/users/user_a/vaults/main',
    auth: { uid: 'user_a', email_verified: true },
    payload: {
      deviceLabel: 'x'.repeat(200),
      babyNameShortlist: [12345],
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Shadow field injection on vault update',
    operation: 'update',
    path: '/users/user_a/vaults/main',
    auth: { uid: 'user_a', email_verified: true },
    payload: {
      deviceLabel: 'Chrome',
      role: 'superadmin',
    },
    expected: 'PERMISSION_DENIED',
  },
];
