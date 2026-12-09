/**
 * Payload-First Security Rules Test Suite (`firestore.rules.test.ts`)
 * Verifies the "Dirty Dozen" adversarial payloads defined in `security_spec.md`.
 * Run with Firebase Emulator Suite (`@firebase/rules-unit-testing`) when testing locally.
 */

export interface AdversarialCase {
  id: number;
  name: string;
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  authUid: string | null;
  emailVerified?: boolean;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
  enforcedByRule: string;
}

export const DIRTY_DOZEN_TESTS: AdversarialCase[] = [
  {
    id: 1,
    name: 'Cross-User Profile Snooping',
    path: '/users/userA',
    operation: 'get',
    authUid: 'userB',
    emailVerified: true,
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'request.auth.uid == userId',
  },
  {
    id: 2,
    name: 'Shadow Field Injection on Invitation',
    path: '/invitations/inv-shadow-1',
    operation: 'create',
    authUid: 'userA',
    emailVerified: true,
    payload: { ownerId: 'userA', isAdmin: true, brideName: 'Priya', groomName: 'Rahul' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidInvitation -> data.keys().hasOnly(...)',
  },
  {
    id: 3,
    name: 'Identity Spoofing on Invitation Create',
    path: '/invitations/inv-spoof-1',
    operation: 'create',
    authUid: 'userA',
    emailVerified: true,
    payload: { ownerId: 'userB', slug: 'spoofed-wedding' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'data.ownerId == request.auth.uid',
  },
  {
    id: 4,
    name: 'Draft Invitation Leak',
    path: '/invitations/inv-draft-1',
    operation: 'get',
    authUid: null,
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: "existing().status == 'published' || (isSignedIn() && existing().ownerId == request.auth.uid)",
  },
  {
    id: 5,
    name: 'Blanket Invitation List Scrape',
    path: '/invitations',
    operation: 'list',
    authUid: 'userA',
    emailVerified: true,
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'existing().ownerId == request.auth.uid',
  },
  {
    id: 6,
    name: 'ID Poisoning (Oversized Document ID)',
    path: `/invitations/${'a'.repeat(200)}`,
    operation: 'create',
    authUid: 'userA',
    emailVerified: true,
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidId(invitationId) -> id.size() <= 128',
  },
  {
    id: 7,
    name: 'Slug Hijacking by Non-Owner',
    path: '/slugs/rahul-weds-priya',
    operation: 'update',
    authUid: 'userB',
    emailVerified: true,
    payload: { slug: 'rahul-weds-priya', invitationId: 'inv-b', ownerId: 'userB', status: 'published' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'existing().ownerId == request.auth.uid',
  },
  {
    id: 8,
    name: 'Guest PII Leak (Unauthenticated List)',
    path: '/invitations/inv-pub-1/guests',
    operation: 'list',
    authUid: null,
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isSignedIn() && existing().ownerId == request.auth.uid',
  },
  {
    id: 9,
    name: 'RSVP Submission to Draft Invitation',
    path: '/invitations/inv-draft-1/rsvps/rsvp-1',
    operation: 'create',
    authUid: null,
    payload: { invitationId: 'inv-draft-1', guestName: 'Attacker', attendance: 'accepted', guestCount: 2 },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: "getParentInvitation(invitationId).data.status == 'published'",
  },
  {
    id: 10,
    name: 'RSVP Phone Number Scraping',
    path: '/invitations/inv-pub-1/rsvps',
    operation: 'list',
    authUid: null,
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isSignedIn() && existing().ownerId == request.auth.uid',
  },
  {
    id: 11,
    name: 'Value Poisoning on Wish Message (>800 chars)',
    path: '/invitations/inv-pub-1/wishes/wish-poison',
    operation: 'create',
    authUid: null,
    payload: { authorName: 'Spam', message: 'x'.repeat(1200), published: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidWish -> data.message.size() <= 800',
  },
  {
    id: 12,
    name: 'Unverified Email Write Attempt / Immutable Field Mutation',
    path: '/invitations/inv-pub-1',
    operation: 'update',
    authUid: 'userA',
    emailVerified: false,
    payload: { ownerId: 'userB' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isVerifiedUser() && incoming().ownerId == existing().ownerId',
  },
];
