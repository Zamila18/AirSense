# Organizations, parents and events: Phase 2 notes

**Status:** documentation only. Nothing here is built until the Round 1 gate is passed. Round 1 is a static front-end mockup with fictional sample data: no backend, no database, no messages sent.

This file records:

1. what Round 1 shows and where it lives;
2. the database tables and API endpoints Phase 2 adds;
3. what Round 1 deliberately did not build.

Conventions follow blueprint section 8: PostgreSQL with PostGIS, a UUID `id`, `created_at` and `updated_at` on every table, lower_snake_case names.

## 1. What Round 1 shows

| Area | Screens (routes) | Logic and data |
|---|---|---|
| Sign-in | `/login` and `/signup`: three tabs (General user, Doctor, Organization). General user has an "I'm a parent or guardian" switch. Organization has "School or employer" or "Social-service org". The sign-up form asks only name, email and password (plus the BMDC number for doctors) | `src/components/auth.tsx` |
| Account setup and Profile | A setup popup on the dashboard after sign-up (one question per screen, every one skippable), and `/doctor/profile`, `/institution/profile`, `/org/profile` (completion ring, editable answers, "See how others see you"). Profile pictures for every account | `src/lib/account-setup.ts`, `src/components/account-setup.tsx`, `src/components/profile-cards.tsx`, `src/components/avatar.tsx`, `src/data/account-setup.json`, `src/data/account-profiles.json` |
| School or employer | `/institution` (today's activities and the decision panel), `/institution/group`, `/institution/health`, `/institution/me` | `src/lib/activityDecision.ts` (engine), `src/lib/institutions.ts`, `src/lib/notices.ts`, `src/data/org-activity-rules.json`, `src/data/forecast-sites.json`, `src/data/institutions.json`, `src/data/notification-templates.json` |
| Parent | `/parent` (one child only), `/parent/privacy`, `/parent/events` | `childProfile()` in `src/lib/institutions.ts` |
| Social-service org | `/org` (hotspot board with the inspection), `/org/areas` (area-wise table), `/org/events` (your events), `/org/events/new`, `/org/events/edit?e=<id>` and `/org/events/view?e=<id>` (host view: cover photo, edit, updates with photos, pin and delete, notify once, postpone, cancel) | `src/components/social.tsx`, `src/data/wards.json` |
| Citizen events | `/dashboard/events` and `/dashboard/events/[id]` (social-feed layout, drawn covers, "Interested" (the host sees who), invite, calendar file), and the "Near you" card on Home | `src/lib/events.ts`, `src/components/events.tsx`, `src/components/event-art.tsx`, `src/data/events.json` |
| Profiles people can see | `/dashboard/people/[id]`, `/parent/people/[id]`, `/doctor/people/[id]`, `/org/people/[id]`, `/institution/people/[id]` (general users, doctors and organizations see general users; found from the top search bar by name or @username, picked at sign-up); `/dashboard/doctors/[id]`, `/dashboard/orgs/[id]`, `/parent/orgs/[id]` (general users see doctors and organizations); `/dashboard/profile/public` (your own). Names also on an event's interested list, under the thanks on an update and on a hotspot (board and map). Health only for the person's own doctor | `src/lib/people.ts`, `src/components/profiles.tsx`, `src/components/person-chip.tsx`, `src/components/top-search.tsx`, `src/lib/username.ts`, `src/data/people.json` |
| Permissions and privacy | Every screen checks `can(role, action, actor, target)` | `src/lib/permissions.ts`, `src/lib/privacy.ts` |
| Tests | O1–O8 activity examples, the full permissions matrix, messages, delivery caps, privacy thresholds, events | `src/lib/activityDecision.test.ts`, `src/lib/orgs.test.ts` |

Settings chosen by the owner (4 Dec 2026), in `src/data/app-config.json`:

- anyone under 18 is a managed child;
- group counts need at least 10 people inside an organization, and at least 20 before they are shown publicly;
- event notices are on by default for adults, at most 2 a week across all organizations, never sent to children;
- a change to an activity within 2 hours of its start may skip quiet hours.

The activity rules are illustrative and carry `"approvedBy": null`. A medical advisor must review every number before real use.

## 2. Phase 2 tables

| Table | Key columns | Notes |
|---|---|---|
| `organisations` (extend 8.2) | + `category` (institution, social_service), `sub_type`, `verification_status`, `verified_by`, `verified_at`, `logo_path`, `description_en`, `description_bn`, `sla_hours` | Keep the existing `type` and `coverage` for routing |
| `org_sites` | `org_id`, `name`, `location` (Point), `area_key`, `has_indoor_space` | |
| `org_groups` | `org_id`, `site_id`, `name`, `kind` (class, team, shift), `age_band`, `workload` | |
| `org_memberships` | `user_id` or `child_profile_id`, `org_id`, `org_role`, `status` (invited, active, left, suspended) | Unique on (subject, org, role) |
| `group_memberships` | `membership_id`, `group_id`, `is_lead` | A teacher or supervisor has `is_lead` |
| `child_profiles` | `guardian_user_ids`, `name`, `birth_year`, the same health fields as `health_profiles` | Encrypted like `health_profiles` |
| `guardianships` | `guardian_user_id`, `child_profile_id`, `relationship`, `invite_code_hash`, `status`, `confirmed_by`, `consented_at` | At most 2 guardians per child (config) |
| `health_share_consents` | `subject_id`, `org_id`, `share_level`, `note`, `granted_by`, `valid_until`, `revoked_at` | Every read is written to `audit_logs` |
| `scheduled_activities` | `org_id`, `group_id`, `site_id`, `type`, `starts_at`, `ends_at`, `intensity`, `essential`, `indoor_possible` | |
| `activity_decisions` | `activity_id`, `suggested`, `final`, `reasons` (jsonb), `inputs_snapshot` (jsonb), `rule_version`, `decided_by`, `override_reason`, `new_slot_start` | An immutable log; an undo adds a new row |
| `org_rules` | `org_id`, `config` (jsonb), `version`, `approved_by`, `approved_at` | Per-organization overrides of the default rules |
| `notices` and `notice_recipients` | `org_id`, `type`, `template_id`, `payload`, `sent_by`; per recipient `lang`, `channel`, `sent_at`, `read_at`, `acknowledged_at`, `briefed_in_person_by` | Deduplicated on (recipient, type, entity, date) |
| `wellbeing_events` | `subject_id`, `org_id`, `reported_by`, `kind` (self, observation), `chips`, `text`, `is_red_flag`, `at` | Visible only to the subject, the guardian, the group lead and the health focal person |
| `wards` | `name`, `city_corp`, `boundary` (Polygon) | |
| `inspections` | `hotspot_id`, `report_id`, `org_id`, `inspector_id`, `checklist` (jsonb), `severity`, `recommended_action`, `media_ids` | |
| `events` | `org_id`, `type`, `title_en`, `title_bn`, `description_en`, `description_bn`, `location` (Point), `ward_id`, `hotspot_id`, `starts_at`, `ends_at`, `what_to_bring`, `contact`, `goal_helpers`, `status` (posted, postponed, cancelled), `status_reason` | GiST index on `location` for "near me" |
| `event_updates` | `event_id`, `org_id`, `text_en`, `text_bn`, `posted_by`, `posted_at` | The organizer's posts on the event page (added for the feed layout) |
| `event_interest` | `event_id`, `user_id`, `reminder_on` | The person's own bookmark. The organizer sees only the count |

## 3. Phase 2 endpoints (add to blueprint 11.1)

| Group | Endpoints |
|---|---|
| Organizations | `GET /orgs`, `POST /orgs`, `POST /orgs/{id}/verify` (platform admin only), `GET /orgs/{id}/members`, `POST /orgs/{id}/members`, `POST /orgs/{id}/invites` |
| Parents | `POST /guardianships/link`, `GET /parent/children/{cid}/feed` |
| Activities | `GET /orgs/{id}/activities?date`, `POST /orgs/{id}/activities/{aid}/evaluate`, `POST /orgs/{id}/activities/{aid}/decision`, `POST /orgs/{id}/notices` |
| Members | `POST /me/unwell`, `PUT /me/share-consents/{orgId}` |
| Social-service orgs | `GET /wards/{id}/summary`, `POST /inspections` |
| Events | `GET /events?lat&lon&radius`, `POST /events`, `PATCH /events/{id}`, `POST /events/{id}/updates`, `PUT /events/{id}/interest`, `DELETE /events/{id}/interest` |

The server checks authorization on every call, using the same matrix as `src/lib/permissions.ts` (blueprint 15.1, least privilege). The front-end checks in Round 1 are for display only.

## 4. Rules Phase 2 must keep

- **A person decides.** The engine only suggests; nothing is sent until a teacher, supervisor or admin confirms. A choice that is less protective than the suggestion needs the admin and a written reason.
- **"Go ahead" sends nothing.** Only a change waits for a confirmation and produces a message.
- **No message names a condition.** A class-wide parent message carries the same generic reliever line for everyone.
- **Share levels are the member's (or guardian's) choice** and can be revoked at any time. Every read of shared health information is logged and shown in the person's access log.
- **Group numbers** follow the thresholds above (10 internal, 20 public).
- **Delivery.** At most 3 non-urgent institution messages a day, with extras bundled into one digest. Quiet hours are skipped only for urgent messages and for activity changes within 2 hours of the start.
- **Unwell reports.** A red-flag "I feel unwell" always shows urgent help (999) first, then alerts the group lead and health focal person.
- **Profiles.** Doctors and organizations never see each other's profiles. General users see each other's public profiles. A general user's profile is public information only; health shows only to the person's own doctor, and every such read should be logged like shared health. Everyone on an event sees who tapped Interested, by name, and the app says so when they tap it.
- **Events are encouragement only.** No sign-up list, no check-in, no points. An event never closes a report or hotspot; those close only through the task flow with before and after photos.
- **Event notices** are never sent to children and never use health data.

## 5. Not built in Round 1

| Item | Round 1 state | Phase 2 work |
|---|---|---|
| "View as" for social-service roles | The institution screens have a "View as" switch. A social-service account belongs to one organization and sees only its own events and hotspots | Field officer, event coordinator and social admin views, using the matrix |
| Inspection form | One sample inspection (`in-h4`) shown on the hotspot board | The full checklist form with photos, writing to `inspections` |
| Task kanban changes | The existing hotspot board is unchanged | Link tasks to inspections and events |
| Printable area report | The area-wise table only | A printable or PDF monthly summary per ward |
| Events layer on the Map | Events show on the list, the event page and Home | Event pins on `/dashboard/map`, filtered by radius |
| Real invite codes | The parent screen shows the 8-character code design only | Hashed codes, expiry, guardian confirmation |
| SMS and IVR | All messages are "Sent (simulation)" in the app | SMS and voice for parents and workers without smartphones, through an approved gateway |
| Organization verification | Sample organizations are marked verified | A platform-admin review with documents |
| Heat index | Rules use air temperature | Switch to heat index or WBGT once a trusted source is chosen |
| Real forecasts | `forecast-sites.json` holds December-realistic sample values; heat rules show only in tests (O5) | Live hourly forecasts per site |
| Event photos and profile pictures | Organizers upload a cover and photos in updates; every account uploads a profile picture or logo. All are downscaled and kept in the browser only; events without a photo use the drawn cover for their type (`src/components/event-art.tsx`) | Storage, moderation and takedown for uploaded photos |
| Questions and thanks on events | "Ask the organizer" and "Say thanks" are simulations | Stored questions with organizer replies |
| Bangla review | Every message template exists in Bangla | A native speaker checks every Bangla template before real use |
