# Security Specification & Payload-First TDD (`security_spec.md`)

## 1. Data Invariants
1. **User PII Isolation**: `/users/{userId}` can only be read or written by the authenticated user matching `userId`. No cross-user reads or listing allowed.
2. **Invitation Ownership & Draft Privacy**: An invitation in `draft` state is strictly private to its `ownerId`. Only invitations with `status == 'published'` may be read via `get` by unauthenticated visitors. Listing `/invitations` is strictly restricted to `resource.data.ownerId == request.auth.uid`.
3. **Slug Ownership & Uniqueness**: `/slugs/{slug}` maps a lowercase slug (`^[a-z0-9\-]+$`) to an `invitationId` and `ownerId`. Only the `ownerId` may modify or delete the slug mapping.
4. **Master Gate for Subcollections**: Every subcollection under `/invitations/{invitationId}` verifies the parent invitation via `get()` for owner writes and guest submissions.
5. **Guest PII Isolation**: `/invitations/{invitationId}/guests/{guestId}` contains guest phone/email PII and is strictly readable/writable only by the invitation `ownerId`. Personalised guest greetings use `/guestPasses/{token}` containing only `displayName` (zero PII).
6. **Public RSVP Write-Only Privacy**: Guests can submit an RSVP to `/invitations/{invitationId}/rsvps/{rsvpId}` ONLY if the parent invitation is `published`. Reading or listing RSVPs (which may contain guest phone numbers) is strictly restricted to the invitation `ownerId`.
7. **Public Wishes Wall**: Guests can post wishes to `/invitations/{invitationId}/wishes/{wishId}` ONLY if the parent invitation is `published` and `published == true`. Only the owner can delete wishes.
8. **Temporal & Schema Integrity**: Every document enforces exact `hasAll` / `hasOnly` keys, string `.size()` bounds, array `.size()` bounds, immutable `ownerId` and `createdAt`, and server `request.time` timestamps.

## 2. The "Dirty Dozen" Attack Payloads
1. **Cross-User Profile Snooping**: User B attempts `get` on `/users/userA`. Expected: `PERMISSION_DENIED`.
2. **Shadow Field Injection on Invitation**: Owner attempts to create an invitation with extra ghost field `isAdmin: true`. Expected: `PERMISSION_DENIED`.
3. **Identity Spoofing on Invitation Create**: User A attempts to create an invitation with `ownerId: "userB"`. Expected: `PERMISSION_DENIED`.
4. **Draft Invitation Leak**: Unauthenticated guest attempts `get` on an invitation with `status: "draft"`. Expected: `PERMISSION_DENIED`.
5. **Blanket Invitation List Scrape**: User A attempts unfiltered `list` on `/invitations` containing User B's documents. Expected: `PERMISSION_DENIED`.
6. **ID Poisoning**: User A attempts to write to `/invitations/` + `'a'.repeat(200)`. Expected: `PERMISSION_DENIED`.
7. **Slug Hijacking**: User B attempts to update `/slugs/rahul-weds-priya` owned by User A. Expected: `PERMISSION_DENIED`.
8. **Guest PII Leak**: Unauthenticated guest or User B attempts `get`/`list` on `/invitations/{id}/guests`. Expected: `PERMISSION_DENIED`.
9. **RSVP Submission to Draft Invitation**: Unauthenticated visitor attempts to create an RSVP on an unpublished draft invitation. Expected: `PERMISSION_DENIED`.
10. **RSVP Snooping**: Unauthenticated visitor attempts to `list` `/invitations/{id}/rsvps` to harvest phone numbers. Expected: `PERMISSION_DENIED`.
11. **Value Poisoning on Wish**: Visitor attempts to submit a wish with `message` exceeding 800 characters or invalid `ownerId`. Expected: `PERMISSION_DENIED`.
12. **Timestamp Forgery / Owner Mutation**: Owner attempts to update an invitation changing `ownerId` or `createdAt`, or sending a client-forged `updatedAt`. Expected: `PERMISSION_DENIED`.
