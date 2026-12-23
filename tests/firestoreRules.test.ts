import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const rulesContent = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
const blueprint = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'firebase-blueprint.json'), 'utf8')
) as { firestore: Record<string, unknown> };

function extractMatchBlock(collectionPath: string): string {
  const escaped = collectionPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const startMatch = new RegExp(`match\\s+${escaped}\\s*\\{`).exec(rulesContent);
  expect(startMatch, `Missing match block for ${collectionPath}`).toBeTruthy();
  const startIdx = startMatch!.index;
  const openBraceIdx = startIdx + startMatch![0].length - 1;
  let depth = 0;
  let endIdx = openBraceIdx;
  for (let i = openBraceIdx; i < rulesContent.length; i++) {
    if (rulesContent[i] === '{') depth++;
    if (rulesContent[i] === '}') {
      depth--;
      if (depth === 0) {
        endIdx = i + 1;
        break;
      }
    }
  }
  return rulesContent.slice(startIdx, endIdx);
}

describe('Firestore Security Rules Structural & Least-Privilege Audit', () => {
  it('enforces a global default-deny catch-all rule', () => {
    expect(rulesContent).toMatch(/match\s+\/\{document=\*\*\}\s*\{\s*allow\s+read,\s*write:\s*if\s+false;\s*\}/);
  });

  it('covers every top-level collection defined in firebase-blueprint.json', () => {
    const topLevelCollections = Object.keys(blueprint.firestore).filter(
      p => p.split('/').filter(Boolean).length === 2
    );
    for (const colPath of topLevelCollections) {
      expect(() => extractMatchBlock(colPath)).not.toThrow();
    }
  });

  it('separates Super Admin authority from regular Admin in /admins and /members', () => {
    expect(rulesContent).toContain('request.auth.token.email_verified == true');
    expect(rulesContent).toContain("function isSuperAdmin()");

    const adminsBlock = extractMatchBlock('/admins/{adminId}');
    expect(adminsBlock).toContain('allow list: if false;');
    expect(adminsBlock).toContain('isSuperAdmin()');
    expect(adminsBlock).not.toMatch(/allow\s+create,\s*update:\s*if[^;]*\|\|\s*isAdmin\(\)/);
    expect(adminsBlock).toMatch(/allow\s+delete:\s*if\s+isSuperAdmin\(\)/);

    const membersBlock = extractMatchBlock('/members/{memberId}');
    expect(membersBlock).toContain("!(existing().role in ['admin', 'super_admin'])");
    expect(membersBlock).toContain("!(incoming().role in ['admin', 'super_admin'])");
    expect(membersBlock).toContain("incoming().role == 'guest'");
    expect(membersBlock).toContain("incoming().status == 'Pending'");
    expect(membersBlock).toContain('incoming().role == existing().role');
    expect(membersBlock).toContain('incoming().status == existing().status');
  });

  it('protects /member_id_index against unauthenticated probing, enumeration, and orphan reservations', () => {
    const indexBlock = extractMatchBlock('/member_id_index/{memberIdKey}');
    expect(indexBlock).not.toContain('allow get: if isValidId(memberIdKey);');
    expect(indexBlock).not.toContain('resource == null ||');
    expect(indexBlock).toMatch(/allow\s+get:\s*if\s+isSignedIn\(\)/);
    expect(indexBlock).toContain('resource != null && resource.data.uid == request.auth.uid');
    expect(indexBlock).toContain('allow list: if false;');
    expect(indexBlock).toContain('isValidMemberIdIndex(incoming(), memberIdKey)');
    expect(indexBlock).toContain('existsAfter(/databases/$(database)/documents/members/');
    expect(indexBlock).toContain('existing().uid == incoming().uid');
  });

  it('enforces atomic cross-collection consistency across members, member_directory, and member_id_index', () => {
    expect(rulesContent).toContain('function isCanonicalMemberId(val)');
    const membersBlock = extractMatchBlock('/members/{memberId}');
    expect(membersBlock).toContain('existsAfter(/databases/$(database)/documents/member_id_index/');
    expect(membersBlock).toContain('existsAfter(/databases/$(database)/documents/member_directory/');
    expect(membersBlock).toContain('allow list: if isAdmin();');

    const directoryBlock = extractMatchBlock('/member_directory/{memberId}');
    expect(directoryBlock).toContain('existsAfter(/databases/$(database)/documents/members/');
    expect(directoryBlock).toContain('isDirectoryConsistentWithMemberAfter(memberId, incoming())');
    expect(directoryBlock).toContain("!(get(/databases/$(database)/documents/members/$(memberId)).data.role in ['admin', 'super_admin'])");
    expect(membersBlock).toContain('isMemberCrossDocConsistentOnUpdate(memberId)');
    expect(membersBlock).toContain('!existsAfter(/databases/$(database)/documents/member_directory/$(memberId))');
    expect(membersBlock).toContain('!existsAfter(/databases/$(database)/documents/member_id_index/$(existing().memberId))');
  });

  it('enforces explicit donor phoneConsent and Active membership on /blood_donors', () => {
    expect(rulesContent).toContain('data.directoryListed == (data.phoneConsent && data.isAvailable)');
    const donorBlock = extractMatchBlock('/blood_donors/{donorId}');
    expect(donorBlock).toContain('isActiveMember()');
    expect(donorBlock).toContain('phoneConsent == true');
    expect(donorBlock).toContain('directoryListed == true');
    expect(donorBlock).toContain('isAvailable == true');
    expect(donorBlock).not.toMatch(/allow\s+list:\s*if\s+true/);
  });

  it('eliminates public list/get exposure on /meetings and gates /albums by visibility', () => {
    const meetingsBlock = extractMatchBlock('/meetings/{meetingId}');
    expect(meetingsBlock).not.toMatch(/allow\s+list:\s*if\s+true/);
    expect(meetingsBlock).toContain('isExecutive()');
    expect(meetingsBlock).toContain("visibility == 'members'");
    expect(meetingsBlock).toContain('isActiveMember()');

    const albumsBlock = extractMatchBlock('/albums/{albumId}');
    expect(albumsBlock).not.toMatch(/allow\s+list:\s*if\s+true/);
    expect(albumsBlock).toContain("visibility == 'public'");
    expect(albumsBlock).toContain("visibility == 'members'");
    expect(albumsBlock).toContain('isSecretary()');
  });

  it('restricts financial ledger and enforces RSVP status, capacity, and atomic counter sync', () => {
    const txBlock = extractMatchBlock('/transactions/{transactionId}');
    expect(txBlock).toContain('allow get: if isTreasurer()');
    expect(txBlock).toContain('allow list: if isTreasurer()');

    const eventsBlock = extractMatchBlock('/events/{eventId}');
    expect(eventsBlock).toContain('isActiveMember()');
    expect(eventsBlock).toContain('existsAfter(');
    expect(eventsBlock).toContain("existing().status in ['upcoming', 'ongoing']");
    expect(eventsBlock).toContain("existing().get('maxParticipants', 100000)");
    expect(eventsBlock).toContain("get(/databases/$(database)/documents/events/$(eventId)).data.status in ['upcoming', 'ongoing']");
    // Public event documents must NEVER expose cancelled member UIDs
    expect(rulesContent).not.toContain('lastCancelledRsvpUid');
    expect(JSON.stringify(blueprint)).not.toContain('lastCancelledRsvpUid');
    expect(eventsBlock).toContain('!existsAfter(/databases/$(database)/documents/events/$(eventId)/admin_controls/rsvp_cancellation)');

    const adminControlsBlock = extractMatchBlock('/admin_controls/{controlId}');
    expect(adminControlsBlock).toContain("allow get: if isSecretary() && isValidId(eventId) && controlId == 'rsvp_cancellation';");
    expect(adminControlsBlock).toContain('allow list: if false;');
    expect(adminControlsBlock).toContain('incoming().operationSeq == 1');
    expect(adminControlsBlock).toContain('incoming().operationSeq == existing().operationSeq + 1');

    const rsvpBlock = extractMatchBlock('/rsvps/{userId}');
    expect(rsvpBlock).toContain('allow list: if isSignedIn() && (isSecretary() || resource.data.uid == request.auth.uid);');
    expect(rsvpBlock).not.toMatch(/allow\s+delete:\s*if[^;]*\|\|\s*isSecretary\(\)\s*;/);
    expect(rsvpBlock).toContain('isRsvpCancelControlUnchanged(eventId)');
    expect(rsvpBlock).toContain('isRsvpCancelSeqIncremented(eventId)');
    expect(rsvpBlock).toContain('getAfter(/databases/$(database)/documents/events/$(eventId)/admin_controls/rsvp_cancellation).data.targetUid == userId');
    expect(rsvpBlock).toContain('!existsAfter(/databases/$(database)/documents/events/$(eventId))');
    expect(rsvpBlock).toContain('!existsAfter(/databases/$(database)/documents/events/$(eventId)/admin_controls/rsvp_cancellation)');
  });
});
