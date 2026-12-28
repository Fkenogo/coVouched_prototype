# Prototype decision records — COU-WS-PER-001

Proposed identifiers only. None is claimed as incorporated into the authoritative product decision register.

| ID | Decision | Source |
|---|---|---|
| D34 | Every active, eligible Work Passport, public or private, is discoverable through a public summary card. Supersedes the earlier exclusion of private passports from public discovery. | Founder direction, 28 December 2026 |
| D35 | The minimum summary is name, photograph (or initials), professional headline, and city and country, where supplied. These supersede the earlier per-field "private" choices for headline, location and photograph wherever the summary appears, so those three controls are shown as always visible. | Founder direction |
| D36 | The holder chooses any further summary detail. Public passports default to showing skills, availability, recent work and record counts; private passports default to none. Professional summary text and representation default to off. | Founder direction; defaults are an implementation judgement |
| D37 | Discoverability, detailed access, record visibility and engagement permission are separate controls. Approved detailed access covers one viewer and shows only records marked public. It grants no evaluation, presentation, enquiry, shortlist or assignment right. | Founder direction |
| D38 | A private passport accepts detailed-access requests by default, or none at all. Summary selections are visible to everyone either way. | Implementation judgement |
| D39 | A qualification's type is chosen explicitly by the holder when added; type, origin and confirmation are held and shown separately. | Assignment §8 |

## Carry-forward

- **Consent for existing private holders.** Production must tell people who already chose "Private" that a summary card becomes discoverable, and settle the consent basis, before listing them. Raised by automated security review; the prototype uses synthetic data only.
- **Photograph in the minimum summary.** A holder can remove the photograph but cannot hide a supplied one. Confirm this is intended.
- **Two qualification stores.** Institution credentials and guided-creation entries are presented as one list and matched by id; asking for confirmation copies an entry into the credential store. Edits, removal and visibility changes are propagated to the copy. Engineering must replace this with one record.
- **Server-side enforcement is mandatory.** Summary-only access, per-viewer approval, withdrawal and matching exclusions are enforced only in browser code here. Production must enforce them in the service, including search results, counts and match explanations.
- **Institution invitations** are recorded and not sent. Delivery, identity and authority checks do not exist.
- **Notifications, account security and PDF export** are stated as not available.
- **Contacts to private-passport holders from institutions.** Institutional discovery lists private summaries separately, unmatched, with an access request in the signed-in person's own name. Whether an institution should be able to request access as an organisation is undecided.

## K6 and K16

- **K6** (official confirmation for qualifications created through guided Passport creation): addressed in the prototype. A guided entry can be sent to the awarding institution from My Passport when that institution is registered and approved; otherwise an invitation is recorded as not sent. Production delivery and authority checks remain open.
- **K16** (academic qualifications distinguished from professional credentials): addressed in the prototype. The type is chosen when a record is added and shown on each entry; it is never inferred from a title. Records without a recorded type are labelled as such. Model reconciliation remains open.
