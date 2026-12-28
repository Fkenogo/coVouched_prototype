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

## COU-WS-PER-001-CORR-001

| ID | Decision | Source |
|---|---|---|
| D40 | For You leads with two groups, "Recommended for you" and "People you may know". Each card states one reason drawn only from what the viewer may already open: public content on a public passport, the summary card on a private one. | Founder feedback; rules are an implementation judgement |
| D41 | Opening a passport is remembered on the device (the last ten) only while personalisation is on. Turning it off deletes the history. | Implementation judgement |
| D42 | Study overlap is worded as possible, and only when both sides give a start and an end. A missing date or month is never assumed. | Assignment |
| D43 | A chosen photograph is part of the minimum summary, with no visibility setting of its own. It is removed, not hidden. | Assignment |
| D44 | Period of study and award date are separate. The holder may edit a self-declared entry only; an edit drops any validity or confirmation request that spoke about the earlier wording. Beside an institution's standing, the period is labelled as declared by the holder. | Assignment; wording is an implementation judgement |
| D45 | Requests shows one presentation of each request: types answered in a panel are not also listed as rows on that tab. | Founder feedback |

## Carry-forward added by CORR-001

- **Visibility consent migration (restated).** Existing users who chose "Private" under the non-discoverable model must receive notice and a valid consent basis before their visibility changes. No migration was performed.
- **Photograph storage.** The prototype re-encodes a picture to a 192px JPEG kept in browser storage. Production needs storage, delivery, size and type enforcement on the server, moderation, takedown and deletion on account closure.
- **Recommendations.** Deterministic rules in the browser. Production needs server-side filtering by permission before anything is compared, a retention rule for browsing history, and an explanation consistent with what was compared.
- **Connections of connections.** Only endorsements the author made public, by someone the viewer is connected with, are used. There is no permission for showing who knows whom; decide before adding it.
- **CV import** in the Personal workspace does not extract qualifications, so there is no CV-derived qualification review to date.
