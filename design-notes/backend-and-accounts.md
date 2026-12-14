# Accounts, workspaces and a database

> Maintainer notes with the research details: `notes/backend-research.md`
> (private, not in the repo).

**Status:** the phased plan is written. It waits for the owner to approve
it. No code yet.

## Goal

Let users register, create workspaces and invite members with roles. Keep
songs and setlists in a hosted database. Keep the Google Sheet mode as an
option. All features are free at first. Paid features come later.

## Users and sign-in

- Sign-in with Google, with email and password, or with an email code.
- Two-factor authentication is optional. The profile has a security
  section. Admins of the system should use it.
- Bot protection on sign-up.
- User data (setlists, notes, preferences) is stored in the profile and
  syncs between devices. Some settings stay per device, for example the
  layout and the font size. Local data moves to the profile on the first
  sign-in.
- Account deletion: the user can transfer their songs to another user or
  publish them. Other private songs are deleted. A workspace owner sees a
  warning: workspaces that the user does not transfer are lost. The user
  can restore the account within 30 days.

## Workspaces and roles

- Each user has a private personal space with personal setlists.
- A user can create up to 3 workspaces. A workspace has up to 20 members.
  A workspace setting controls if members see the member list. All limits
  are settings.
- Workspaces are always private. A shared link is bound to one user. The
  server checks that the signed-in user is that user.
- Every member can invite users by email. A new member gets the viewer
  role. Only the owner or an admin sets another role.
- Workspace roles: owner, admin, editor, viewer.
  - The owner created the workspace. The owner can transfer ownership. The
    new owner confirms by email within 24 hours. The old owner becomes an
    admin.
  - Admins moderate and publish songs of the workspace. They can block
    members, also other admins. A blocked member can only read. The owner
    sees all blocks. When they block, they can report the user to the
    system admins.
  - Editors add and edit songs. Their changes go to review.
  - Viewers only read.
- System admins are a separate role. They moderate the public catalog, see
  reports and feedback, can ban users in the whole app, can block a
  workspace owner, and can access all workspaces.
- The super admin is the owner of the system. The super admin adds and
  removes system admins.

## Songs

- Fields: title, artist, arranger, language, key, BPM, time signature,
  duration, genre, year, text with chords, video link, hashtags.
- The app also records who added the song.
- An arrangement is a modified version of a song. It links to the original
  song. An arrangement can be public.
- Publication levels: draft, workspace (private, a paid feature later) and
  public (default).
- Owners and admins of a workspace do all actions on the private songs of
  the workspace. They also review the changes of editors.
- Every change of a public song goes to review by system admins. Only a
  system admin deletes a public song. Other users send a delete request
  with a reason.
- A review approves exactly the version that the reviewer saw. Each change
  of a pending request makes a new hash. The server rejects an approval
  with an old hash.
- A duplicate check runs while the user types the title and artist, and
  again in review (lyrics similarity). A system admin can merge duplicates.
- A workspace that uses a public song always shows the newest approved
  version. A user can make a private copy at any time (a paid feature
  later).
- The app records who added, edited and approved a song, and when. It
  keeps up to 5 previous versions for 30 days. A user with the right role
  can restore a version. The admin panel shows a diff.
- Each song has a stable ID. Setlists and personal data refer to the ID,
  not to the song name.

## Setlists, offline and sync

- Personal setlists in the personal space. Workspace setlists made by the
  owner or admins.
- The user can edit offline. The app sends the change when the device is
  online again, and shows if each change is saved. When two users change
  the same song, the app shows both versions and asks the user.

## Google Sheet mode

- The user can switch between the database mode and the Google Sheet mode.
- The user can save many sheets and give each sheet a name.
- The app keeps settings per sheet. The user can copy the settings of one
  sheet to another sheet.
- Later: import and export of songs between a sheet and the database. The
  user selects which songs to import or export.

## Live session

- The owner or an admin starts the metronome. The leader device plays the
  click. Other devices show the blink effect. Each user can turn on the
  click on their own device (for example in headphones), with an audio
  delay setting for wireless headsets.
- All devices must start the blink at the same moment:
  - Each device measures the offset between its clock and the server clock.
  - The server sends a start time in server time, a short time in the
    future.
  - Each device schedules the beats from that start time. The beats do not
    depend on when a message arrives.
- The BPM changes only in edit mode, not during play.

## Feedback, errors and analytics

- Users send feedback from the app with up to 4 screenshots.
- System admins see feedback in the admin panel. They can turn on push
  notifications, at most one per hour.
- The app reports errors so that the maintainers can fix them.
- Usage analytics only after the user gives consent. Without consent, the
  app counts only anonymous page views without cookies.

## UI

- The current look and components stay. New screens use the same style.
- Mobile: bottom tabs. Desktop: a sidebar with the space switcher.
- The admin panel is part of the same app, at `/admin`, visible only to
  admins.
- Song history with diff and version restore.

## Later, as separate features

- Paid plans: private songs, private copies and other features.
- Chat between members of a workspace.
- Tempo change during a live session, from the next bar.

## Phases

Each phase is small and ships on its own. Phase 2 ships in this
repository, on the current site. The later phases are developed
separately and tested locally and on a test address first. The current
site stays online in Google Sheet mode. Users move their local data with
an export file and an import on the new site.

1. Setup: accounts with the providers. No code.
2. Saved sheets: many named Google Sheets, data per sheet, copy settings
   between sheets, export of all sheets in one file. No server needed.
3. Platform base: API, database, clean URLs, automatic deploy to a test
   address.
4. Own domain (needs the domain): the new site goes live in Google Sheet
   mode; account features stay hidden.
5. Accounts: sign-in, profile, security section with two-factor
   authentication and passkeys.
6. Workspaces: personal space, team workspaces, members, roles, invites
   (link and in-app list), blocks, ownership transfer.
7. Songs in the database: save paths with review, versions, history,
   diff, restore, hashtags, offline edits with save states and conflicts.
8. Public catalog: publication, moderation by system admins, duplicate
   check, merge, arrangements; first part of the admin panel.
9. Copyright reports: a "Report copyright infringement" button on each
   public song, a notice form, a review queue for admins with a fast
   response target, counter-notices and a rule for repeat infringers.
10. Public song pages: each approved public song gets its own page that
    search engines can index, with a sitemap. Only after the copyright
    reports work.
11. Setlists and personal data sync: setlists in the database, synced
    personal data, settings per device, local data moves to the account on
    the first sign-in.
12. Admin panel: users, bans, workspaces, reports, limits, system admins.
13. Feedback with screenshots; push notifications for system admins.
14. Live session: shared start time, clock sync, blink, click on each
    device.
15. Email (needs the domain): invite, ownership transfer and copyright
    emails in all app languages.
16. Account deletion with restore within 30 days; data export.
17. Consent banner, error reports and usage analytics after consent.
18. Launch (needs the domain): privacy policy and terms in all app
    languages, landing page and FAQ updates, accounts on for all users, a
    notice with the new address on the current site.
19. Later: tools against offensive content, as a separate work item.

## Before release

- Rewrite the privacy policy and the terms: the app stores data on a
  server. The current policy says that the app uses no analytics.
- Add a cookie and consent banner. Follow the rules of the EU, the UK, the
  USA and other markets.
- Update the landing page and the FAQ: they say "no backend" today.
- Minimum age for an account: 16.
- The terms say that the service does not support piracy and removes
  content when a rights holder asks.
