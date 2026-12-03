# Security Summary

A full security, authentication, Firestore rules, data-integrity, and UI reliability audit was performed on the **Kanchana Renaissance Club (KRC)** React 19 + TypeScript + Vite + Firebase application (`corded-wall-401dl`).

## Key Findings & Remediations

1. **Firestore Access Control & PII Isolation (`firestore.rules`, `firebase-blueprint.json`, `src/services/dataService.ts`)**
   - **Finding:** Sensitive personal fields (`email`, `mobile`, `address`, `dateOfBirth`), member listings, blood donor phone numbers, and privilege documents were exposed or lacked strict schema/immutability boundaries. Static `allow list` rules also had to align cleanly with client query predicates.
   - **Fix:** Deployed least-privilege `firestore.rules` starting with a global default-deny catch-all, strict ID validation (`isValidId`), and schema validators matching `firebase-blueprint.json`.
   - **PII Segregation:** Private member profiles in `/members/{memberId}` are strictly restricted (`get` for account owner or verified admins; `list` for verified admins only). Public/member browsing uses `/member_directory/{memberId}` containing non-sensitive summary fields only.
   - **Role & Status Immutability:** Non-admin `/members/{memberId}` `create` operations force `role == 'guest'`, `status == 'Pending'`, and UID matching; `update` operations lock `role`, `status`, `memberId`, `id`, and `email` immutably with `affectedKeys().hasOnly(...)`.
   - **Admin Bootstrap Verification:** Verified admin elevation (`isVerifiedAdminEmail()`) requires both the exact authorized email and `request.auth.token.email_verified == true`. `/admins/{adminId}` disables `list` enumeration.
   - **Blood Donor Privacy:** `/blood_donors/{donorId}` requires Firebase authentication (`isSignedIn()`), tracks `ownerUid`, validates blood group enums, and scopes `list` queries to `isAvailable == true`, `ownerUid == request.auth.uid`, or verified admins.

2. **Authentication, Session Trust & Password Management (`src/context/AuthContext.tsx`, `src/lib/firebase.ts`, `src/pages/MyProfilePage.tsx`)**
   - **Finding:** Earlier session restoration and role preview flows relied on local state shortcuts, demo/test role switchers, an auto-approve shortcut on registration, and a simulated password-change modal without Firebase re-authentication.
   - **Fix:** Removed all demo login helpers (`loginAsDemoUser`, `isDemoMode`), developer quick-login role switchers, and registration test-approve shortcuts. Authentication now relies exclusively on Firebase `onAuthStateChanged` bound strictly to `fbUser.uid`, sends verification email on sign-up, masks internal Firebase diagnostic JSON in user-facing error messages (`getFriendlyErrorMessage`), and wires real Firebase password changes with credential re-authentication (`changePasswordWithReauth`) plus Google-provider detection.

3. **Atomic Event RSVP & Cloud Cache Consistency (`src/services/dataService.ts`, `firestore.rules`)**
   - **Finding:** Client RSVP relied on a global boolean flag and unguarded event updates; empty Firestore snapshots could preserve stale cached records; `window.alert` was used across several pages.
   - **Fix:** Migrated RSVP tracking to `/events/{eventId}/rsvps/{uid}` updated atomically via `writeBatch` and validated in Firestore rules with `existsAfter` / `!existsAfter` and `participantsCount +/- 1` constraints. Fixed all `fetch*` sync methods to clear stale local entries when Firestore returns empty snapshots, synced meeting/album writes to Firestore, dynamically computed finance totals, neutralized CSV formula injection (`escapeCsvCell`), validated external `https://`/`http://` URLs (`isValidHttpUrl`), and replaced all `window.alert` calls with non-blocking in-app UI banners/toasts and real file downloads.

4. **Frontend Safety, Medical Defaults & Honest Empty States (`src/pages/*`, `src/components/*`)**
   - **Finding:** Unset blood groups defaulted to `'B+'` in profile/card/donor views; empty albums showed hardcoded stock photos; profile pages rendered hardcoded fallback statistics and sample activity lists; photo uploads offered sample placeholders without real file processing.
   - **Fix:** Removed hardcoded fallback statistics/activities and dummy member counts (`১৫৬+`), replaced `'B+'` defaults with explicit unset indicators or required user selection, added UI-level PII protection for non-owners on `MemberProfilePage`, gated photo uploads by role, implemented client-side JPEG/PNG/WebP canvas compression and URL validation in `UploadPhotoModal`, and locked email editing for non-admin users in `EditProfileModal`.

---

## PoC Verification

- **Firestore Rules Compilation & Deployment:**
  - Verified hardened rules in `/firestore.rules` deployed cleanly to Firebase (`fax.DeployRules` returned success with zero syntax or validation warnings).
- **Authorization & Client Guard Verification:**
  - Verified via static codebase search (`grep -rnE 'alert\(|window\.open|dangerouslySetInnerHTML|isDemoMode|loginAsDemoUser' src`) that all demo privilege switchers, browser `alert()` calls, `window.open` popups, and raw HTML injections are absent from `src/`.
  - Verified `updateCurrentUserProfile` strips `role`, `status`, `memberId`, `id`, and `email` before writing, aligned with server-side `firestore.rules` enforcement.
- **CSV & URL Input Hardening Verification:**
  - Verified CSV exports in `FinancePage.tsx` and `AdminDashboardPage.tsx` pass all cells through `escapeCsvCell()` to neutralize leading formula prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`) and properly call `URL.revokeObjectURL`.
  - Verified URL inputs across `EditProfileModal`, `CreateNoticeModal`, `CreateEventModal`, `GalleryPage`, and `UploadPhotoModal` validate against `isValidHttpUrl` (`http:` / `https:` only).
- **TypeScript & Production Bundle Verification:**
  - Verified clean TypeScript type checking, ESLint linting (`lint_applet`), and Vite production bundle compilation (`compile_applet`).
