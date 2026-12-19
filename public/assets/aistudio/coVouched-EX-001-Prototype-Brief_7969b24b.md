# coVouched — Mobile-first interactive prototype brief

**ID** coVouched-EX-001  
**Version** 0.2  
**Status** Draft for Founder-led experience development  
**Purpose** Google AI Studio Build prompt and subsequent refinement guide

## 1. Build instruction

Build a polished, responsive, mobile-first interactive web application prototype for coVouched. The application demonstrates the Verified Work Passport experience for individuals, visitors, verifiers, organisation representatives and recruitment partner operators.

The prototype will be refined with the Founder in small steps. Once the Founder accepts a specific revision, the accepted shell will become the product experience reference for engineering. Build coherent screens, navigation, data and interactions that can be carried forward into a production application. Keep experience decisions visible and avoid presenting simulated services as operational infrastructure.

Use React and TypeScript with a maintainable component structure and a standard web development setup such as Vite where supported. Deliver runnable source, local setup instructions and a predictable synthetic data set. Prefer local state and browser persistence for the demo. No paid API, Gemini runtime call, real authentication, database, cloud deployment or secret is needed. CV extraction, invitations and verification are simulated with deterministic fictional fixtures.

## 2. Product intent

coVouched helps people maintain a portable work history, collect attributable confirmation for individual records and share selected evidence. Organisations can confirm records within their authority and discover public passports. Professionals can discover potential collaborators and contact them privately.

A Work Passport can contain self-declared, supported and independently confirmed records at the same time. The product name never implies that every claim is verified. Verification, skill endorsement and recommendation are different actions.

The first commercial experience supports employment, contract, consultancy, freelance, project, internship, volunteer and learning records. Keep it useful for people with informal or project-based work histories as well as formal employers.

The initial market context is Uganda, Kenya, Rwanda and Burundi. Design for English and French, modest screen sizes and low bandwidth. The core experience remains sector-neutral. Do not add public popularity counts, followers, likes, ratings, recruitment pipelines or paid credibility indicators.

## 3. Visual direction

Follow the Founder-supplied coVouched colour direction. The reference shows a cyan-blue C, a leaf-green check-shaped V and a dark near-black coVouched wordmark. Preserve the exact coVouched casing. The reference presents horizontal and stacked lockups. Use the horizontal lockup in the header and the symbol alone for compact app icons where an approved asset is available. Keep proportions and clear space. Do not redraw the mark from text or use a substitute checkmark as the logo.

Use these sampled, approximate starting tokens. They guide the prototype and remain subject to final vector brand specifications.

| Token | Value | Use |
| --- | --- | --- |
| Brand blue | #3098C0 | C symbol, brand accents and selected highlights |
| Brand green | #487838 | Check-shaped V and restrained brand accents |
| Brand ink | #101820 | Wordmark and primary text |
| Page background | #F8F8F8 | Neutral page canvas |
| Surface | #FFFFFF | Cards, forms and navigation |
| Action blue | #176480 | Primary buttons, links and focus indicators |
| Confirmed green | #35642B | Confirmed evidence text and subtle status treatments |
| Muted text | #52616B | Secondary labels and supporting text |
| Border | #D9E0E3 | Dividers and input boundaries |
| Warning | #8A4B00 | Pending action or caution text |
| Error | #B42318 | Errors and destructive action text |

Use blue and green with restraint. Keep surfaces predominantly white or neutral light grey and typography dark. The logo wordmark remains dark in the supplied direction. Use the deeper action blue as the button background with white text, and for links on light surfaces. The sampled brand blue has limited contrast for small text on white. Test contrast for every foreground/background pairing and provide visible keyboard focus. Use green confirmation labels only for the specific confirmed evidence, with text and an icon. Self-declared and pending records use neutral labels.

Keep colour, type, spacing, radius and icons in reusable design tokens. Use a readable modern sans-serif for the interface. Avoid trying to match the wordmark font by substituting UI text for the logo. If the reference artwork is unavailable in Studio, use a clearly temporary text wordmark and the colour tokens until the actual assets are supplied.

Use compact, readable typography, clear hierarchy, generous touch targets and visible focus states. Cards should prioritise role, organisation, dates and evidence source. Distinguish evidence types using text and icons as well as colour. Use a small number of meaningful accents. Avoid decorative dashboards, dense tables on mobile, generic stock portraits, animation-heavy screens and oversized marketing hero sections that hide search.

Design at 360–390 px first, then tablet and desktop. Use a compact header with language selection and account access. Signed-in mobile navigation should expose Home, My Passport, Discover and Requests, with settings accessible from the account menu. Desktop may use a sidebar. Keep organisation and partner workspaces clearly separate from personal navigation.

## 4. Language and accessibility

Provide English and French throughout the entire experience. Include navigation, form labels, validation, empty states, status labels, notifications, invitation screens and confirmation messages. Preserve the selected language across navigation and reloads. User-entered names and descriptions remain in their original language.

Use consistent terms.

| English | French |
| --- | --- |
| Work Passport | Passeport professionnel |
| Create your Work Passport | Créer votre passeport professionnel |
| Explore Work Passports | Explorer les passeports professionnels |
| My Passport | Mon passeport |
| Work record | Expérience professionnelle |
| Verification request | Demande de vérification |
| Self-declared | Déclaré par la personne |
| Organisation-confirmed | Confirmé par l’organisation |
| Peer-confirmed | Confirmé par un collègue |
| Request clarification | Demander des précisions |
| Private | Privé |
| Share selected records | Partager les éléments sélectionnés |
| For You | Pour vous |
| Collaboration enquiry | Demande de collaboration |

Use proper French accents, natural phrasing and locale-aware dates. Allow longer French labels to wrap. Use semantic controls, keyboard navigation, labelled form inputs, visible focus, accessible status announcements and adequate contrast. Language switching must retain the current screen and unsaved form state.

## 5. Fictional demo workspace

Seed the following fictional people and organisations. All identities, contact details, records and invitations are invented for demonstration. Use example.com addresses if an email display is needed. Never contact them.

| Person | Context | Starting state |
| --- | --- | --- |
| Aline Ndayizeye | Burundi, project communications specialist | Public passport with one organisation-confirmed role, one self-declared project and a private credential |
| Daniel Okello | Uganda, recruitment partner coordinator | Partner workspace access to synthetic staged drafts only |
| Grace Mutesi | Rwanda, operations consultant | Public passport, open to consultancy, peer-confirmed project |
| Kevin Mwangi | Kenya, design contractor | Public passport, open to collaboration, self-declared work record |
| Mariam Niyonzima | Rwanda, former supervisor | Invited verifier with one pending scoped request |
| Samuel Kato | Uganda, organisation representative | Approved demo authority for one organisation only |
| Jeanne Habimana | Burundi, direct registrant | No active passport, starting from a synthetic French CV |

| Organisation | Type | Starting state |
| --- | --- | --- |
| Cedar Bridge Communications | Fictional agency | Claimed, Samuel has scoped authority |
| Lakeview Project Studio | Fictional consultancy | Unclaimed directory entry |
| Horizon Skills Institute | Fictional training institution | Claimed in demo, no automatic credential verification |
| Northfield Talent Partners | Fictional recruitment partner | Synthetic partner staging workspace |

Seed Aline’s communications role at Cedar Bridge Communications from 2022 to 2024. Seed a separate 2023 project with overlapping dates and a self-declared status. Give Grace a consultancy record at Lakeview Project Studio. Create a private credential for Aline from Horizon Skills Institute and a synthetic unclaimed partner draft for Jeanne. Include one expired invitation, one declined request and one duplicate organisation suggestion.

Add a clearly labelled demo role switcher for these personas and visitor mode. Switching simulates separate sessions and must not expose another person’s private content in public views. Provide reset demo data. Display a visible demo indicator and make all role switching explicit. The switcher is prototype tooling and is not a proposed production feature.

## 6. Information structure

Public routes or equivalent views

- Landing and public search
- Search results and filters
- Public passport detail
- Create or sign in simulation
- Scoped invitation review

Individual workspace

- Home or For You
- My Passport and record editor
- CV import review
- Requests and private enquiries
- Sharing and visibility settings
- Relationships, skills, recommendations and credentials
- Availability and personalisation settings

Organisation workspace

- Organisation directory and claim request
- Scoped verification queue
- Representatives and delegated authority
- Issue a record simulation

Partner workspace

- Synthetic batch staging
- Draft review and duplicate resolution
- Invitation status and claim simulation
- Retention and deletion demonstration

Use a consistent route structure and back navigation. Keep selected persona and language stable across views. All visible primary actions should work or clearly explain a simulated limitation.

## 7. Journey A — Visitor discovery

1. Open a clear landing page with the proposition, search input, Explore Work Passports and Create your Work Passport.
2. Search by name, role, skill, organisation or location. Provide filters for country, sector, skills, availability and evidence source.
3. Show only public passports and public records. Display matching reasons without ranking people by credibility scores.
4. Open a passport. Show identity, overview, availability, work history, relevant skills and separately attributed evidence.
5. Show self-declared and confirmed records distinctly. Never expose private credentials, contact details or verification correspondence.
6. Offer a private collaboration enquiry. If signed out, simulate sign-in and return to the intended action.
7. Demonstrate empty results and clearing filters.

## 8. Journey B — Create and maintain a passport

1. Switch to Jeanne, who has no active passport. Start with manual entry or synthetic CV import.
2. Capture engagement type, organisation, role, dates or ongoing status, location, description and skills.
3. Suggest matching organisations while allowing a new unclaimed entry.
4. Validate date order and missing required fields. Overlapping roles are legitimate and must not inflate elapsed years.
5. Preview the passport and explain the public default. Allow private selection before activation and per-record visibility controls.
6. Activate only after the person reviews and chooses visibility. Show a next action to invite a verifier.
7. Edit a confirmed record. Show which material changes require renewed confirmation and preserve the old attestation.
8. Save, reload and demonstrate that changes persist in the demo.

## 9. Journey C — Synthetic CV import

1. Offer a bundled fictional English CV and a French CV. A user may choose a sample without uploading a real document.
2. Simulate processing with deterministic extracted fields and source references. Clearly mark uncertain and missing values.
3. Show source and editable draft fields together on desktop and in a stacked layout on mobile.
4. Let the individual correct dates, organisation matches, roles and qualifications. Never invent missing facts.
5. Save as a private draft. No extracted record is automatically verified or published.
6. Offer manual entry if extraction fails. Include an error and retry state.
7. On review completion, return to the passport preview and visibility choice.

Do not send documents to external services. Do not require actual file uploads. If a file picker is shown, restrict the demo to bundled samples and explain the simulation.

## 10. Journey D — Verification and correction

1. Aline selects one record and invites Mariam to confirm only the facts she knows.
2. Show the intended verifier, record version, scope, invitation state and expiry.
3. Switch to Mariam and open the simulated invitation. Show only the authorised record content.
4. Offer Confirm, Decline and Request clarification with optional comments.
5. Record the response with verifier identity, relationship, scope and date. Show the result to Aline.
6. A decline or non-response never labels the person dishonest. An expired invitation cannot be used.
7. Aline corrects a material field. Retain the original attestation and mark the changed version as needing fresh confirmation.
8. Demonstrate official organisation confirmation separately from supervisor or peer confirmation. An account alone does not establish authority.

## 11. Journey E — Organisation claim and verification

1. Samuel finds Cedar Bridge Communications and opens the organisation workspace with scoped authority.
2. Show only records explicitly shared for verification within that authority. Confirm a record and issue a synthetic record for an individual to accept.
3. Demonstrate delegated access for one organisation and denial for another.
4. Switch to an unclaimed organisation. Submit a claim request and show pending review.
5. Explain that a directory entry or business email alone grants no administrative rights.
6. Show a claim declined or requiring further evidence, with an appeal or clarification path.
7. Keep organisation actions and individual passport ownership separate.

## 12. Journey F — Relationships and recommendations

1. Grace sees a suggested relationship based on shared project context.
2. Request a relationship with a type and context. The recipient accepts or declines.
3. Preserve directional roles such as supervisor and direct report. A suggestion is never a confirmed relationship.
4. Show a skill endorsement based on personally observed work and a separate voluntary recommendation.
5. Allow optional context and private sharing selection. Show issuer and date.
6. Do not display public counts, scores or rankings. No recommendation is a negative finding.

## 13. Journey G — For You and collaboration

1. Switch between Grace and Kevin. Give them different interests, skills and availability.
2. Show different suggestions using transparent, simple rules. Explain each suggestion with public context.
3. Include complementary capabilities where relevant. Keep search results distinct from personalised suggestions.
4. Allow personalisation to be disabled or reset. Private records must never appear in suggestion explanations.
5. Send a purpose-specific private collaboration enquiry. Show pending, accepted, declined and ignored states.
6. The recipient controls the response. Avoid a public feed or general-purpose social messaging.

## 14. Journey H — Sharing and privacy

1. Aline selects work records for a consultancy-focused share.
2. Preview the recipient view before creating a simulated share link and QR representation.
3. Configure a limited scope and optional expiry. Revoke the link and demonstrate access denial.
4. Show a public versus private passport and record-level visibility. Private passports are excluded from public discovery.
5. Explain that static exports are dated snapshots and previously downloaded copies cannot be recalled.
6. Keep contact details, identity documents, private evidence and correspondence out of public views.

## 15. Journey I — Recruitment partner onboarding

1. Daniel opens the partner workspace and selects a fictional batch of CVs.
2. Show staging, extraction uncertainty and a duplicate identity requiring review.
3. Prepare private, inactive drafts. No public passport or active account is created by staging.
4. Simulate a purpose-specific invitation to Jeanne. Show expiry and a declined invitation.
5. Jeanne claims the intended draft using a simulated single-use invitation, reviews fields and chooses visibility.
6. Reject a wrong-person or reused invitation. Preserve unresolved duplicates for review.
7. Show unclaimed drafts remaining invisible, with an example retention expiry and deletion.
8. Only after activation may the individual invite verifiers. Imported claims start self-declared.

## 16. Trust and state rules

Keep these distinctions visible in the interface and underlying demo data.

- Work record versions are separate from attestations. A record can have several scoped attestations.
- Verification states include pending, confirmed, declined, clarification requested, expired and cancelled.
- Evidence sources include authorised organisation, supervisor or client, peer, validated external source, document support and self-declaration.
- A document upload alone does not confirm a claim. An authenticated user alone does not prove authority.
- Credential authenticity and current validity are separate. Show current, expired, revoked or unknown validity where applicable.
- Organisation claim states include unclaimed, requested, under review, approved and declined.
- Relationships require acceptance. A suggestion or referral creates no trust evidence.
- Share grants are scoped, revocable and time-limited where selected.
- Partner drafts remain private and inactive until the intended person claims and reviews them.
- Public search and personalised results use only information authorised for the relevant audience.
- No paid verification badges, public popularity metrics or hidden reputation scores.

## 17. Implementation shape and handover

Use reusable components for navigation, cards, evidence labels, forms, dialogs, status messages and language selection. Keep translation strings in a central dictionary. Use typed records for people, passports, work versions, credentials, attestations, organisations, relationships, requests, invitations, share grants and partner drafts.

Keep state transitions in testable functions. Scope demo access by active persona and organisation. Separate public view models from private data. Make persistence and reset explicit. Browser storage is only for synthetic demonstration data and is not a production security boundary.

Include a README with install, run, reset and walkthrough instructions. Provide a route map, fixture inventory, state-transition notes and a list of simulated services. Include tests for visibility, invitation reuse, material edits and sharing where practical. Avoid production secrets and third-party dependencies that require credentials.

## 18. Acceptance walkthroughs

The Founder should be able to complete these on a mobile viewport and review the same flows on desktop.

| Check | Expected result |
| --- | --- |
| A | Visitor searches and sees public records only |
| B | New user creates a passport and explicitly chooses visibility |
| C | English and French CV drafts can be corrected before activation |
| D | Verifier confirms one scoped record; a material edit requires renewed confirmation |
| E | Organisation representative cannot access another organisation’s queue |
| F | Relationship request requires acceptance and recommendation remains distinct |
| G | Two personas receive different explainable suggestions and can exchange a private enquiry |
| H | Revoked share stops live access and private fields remain hidden |
| I | Partner draft stays invisible until the intended person claims and reviews it |
| J | Language switch preserves screen and form state; mobile layout remains usable |

Include empty, loading, invalid, expired, declined, duplicate and access-denied states. No dead buttons or links to invented external services. Record known limitations honestly.

## 19. Iterative refinement

Build the initial shell with the complete navigation, synthetic fixtures and core journeys. Review in this order.

1. Landing, discovery and passport detail. Refine visual language and public evidence display.
2. Passport creation, CV review and visibility. Refine forms and mobile usability.
3. Verification, corrections and organisation authority. Refine trust wording and states.
4. Relationships, recommendations, For You and private collaboration.
5. Partner staging, claiming and sharing controls.
6. English/French parity, accessibility and full connected walkthrough.

At each iteration preserve working journeys, record changes and identify unresolved decisions. Use the Founder’s feedback to revise the shell. Do not silently change product rules when adjusting visual design.

## 20. Adoption and engineering boundary

The prototype is a candidate product experience reference. Founder acceptance must identify the exact revision and accepted journeys, with any limitations recorded. Preserve the accepted source, screenshots or walkthrough evidence and change history.

After acceptance, the coVouched Technical Lead will reconcile the shell with the product definition and Miledge disposition. Engineering should adopt the accepted components, navigation, responsive behaviour and interaction semantics progressively. Replace simulated identity, storage, notifications and extraction through reviewed interfaces. Add real authorisation, audit, security, recovery and data handling through separately authorised FEF work packages.

A working prototype does not establish production security, legal readiness, Miledge admission or permission to process real CVs. Keep those decisions separate.


## 21. Studio iteration prompts

After the initial shell is generated, use one prompt at a time. Preserve existing working flows and request a brief change summary after each iteration.

**Pass 1 — Public experience**

Refine only the landing, search and public passport screens. Make the mobile layout clear in English and French. Verify private records never appear in results. Keep the current data model and other journeys intact.

**Pass 2 — Individual experience**

Refine passport creation, synthetic CV review, record editing and publication choices. Demonstrate uncertain fields, overlapping dates, private drafts and material edits. Preserve the visitor journey.

**Pass 3 — Trust**

Refine scoped invitations, verifier responses and organisation claims. Demonstrate pending, declined, expired and correction states. Show exactly what each verifier can confirm and preserve earlier evidence.

**Pass 4 — Discovery and engagement**

Refine For You for two distinct personas, relationship requests, recommendations and private collaboration. Keep explanations based on permitted information and remove popularity metrics.

**Pass 5 — Partner and sharing**

Refine synthetic batch staging, intended-person claiming, duplicate handling, retention expiry and share revocation. Show wrong-person and reused-invitation denial. Preserve earlier flows.

**Pass 6 — Review**

Walk through all acceptance checks in English and French at mobile and desktop widths. Fix only evidenced defects. Summarise changes, remaining limitations and the exact revision ready for Founder review.

## 22. Founder feedback and acceptance record

For each review capture the revision, journey, screen, observed behaviour, requested change, decision and retest result. Keep unresolved questions visible. Acceptance identifies the exact source revision and accepted journey scope. Preserve the final source and review evidence before engineering adoption.

## 23. Project references

The following records govern the project-side product draft. This brief contains the information needed to generate the initial shell without repository access.

- Product definition — docs/02-product/coVouched-PD-001-Product-Definition.md
- Trust and domain model — docs/03-trust/coVouched-TM-001-Trust-and-Domain-Model.md
- Journeys — docs/04-experience/coVouched-UX-001-Journeys.md
- Privacy and pilot — docs/05-pilot/coVouched-PT-001-Privacy-and-Pilot.md
- Master program — docs/00-program/coVouched-MP-001-Master-Program.md
- Decisions — docs/00-program/coVouched-DR-001-Decision-Register.md

The separate Miledge admission process remains governed in the Miledge repository.

## 24. Brand reference

The Founder-supplied colour direction is recorded in docs/01-foundation/brand-references/coVouched-logo-colour-direction.webp. Attach the reference image alongside this brief in Studio. The sampled colours are approximate and do not establish final brand asset specifications. Replace temporary marks with approved vector assets when available.

