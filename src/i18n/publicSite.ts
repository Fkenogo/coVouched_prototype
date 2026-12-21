import { Language } from '../domain';

/**
 * Public website copy (EN/FR). Kept separate from the workspace dictionary so the
 * public experience can be reviewed on its own. All wording is original coVouched copy
 * grounded in the product definition: no guaranteed matches, no automatic verification,
 * no prices, no popularity or ranking signals.
 */

export interface Card {
  title: string;
  body: string;
}

export interface PublicCopy {
  nav: {
    home: string;
    how: string;
    individuals: string;
    institutions: string;
    explore: string;
    signIn: string;
    create: string;
    menu: string;
    closeMenu: string;
    primaryLabel: string;
    langLabel: string;
    demoTools: string;
    demoNote: string;
    demoHide: string;
    demoShow: string;
  };
  hero: {
    title: string;
    body: string;
    primary: string;
    secondary: string;
    institution: string;
    support: string;
    exampleLabel: string;
    exampleNote: string;
    openExample: string;
    share: string;
    sectionWork: string;
    sectionProject: string;
    sectionQualification: string;
    roleCedar: string;
    orgCedar: string;
    datesCedar: string;
    roleProject: string;
    orgProject: string;
    datesProject: string;
    roleQual: string;
    orgQual: string;
    datesQual: string;
    headline: string;
    place: string;
    statusConfirmed: string;
    statusDoc: string;
    statusSelf: string;
  };
  how: {
    title: string;
    intro: string;
    steps: Card[];
    cta: string;
  };
  benefits: {
    title: string;
    intro: string;
    cards: Card[];
    cta: string;
    caution: string;
  };
  collab: {
    title: string;
    example: string;
    points: string[];
    demoLabel: string;
    demoIntro: string;
    steps: { title: string; body: string; action: string }[];
    responses: { confirm: string; clarify: string; decline: string };
    outcomes: { confirm: string; clarify: string; decline: string };
    reset: string;
    note: string;
  };
  evidence: {
    title: string;
    intro: string;
    labels: Card[];
    peerOrg: string;
    caveat: string;
    privacyTitle: string;
    privacyBody: string;
    freeTitle: string;
    freeBody: string;
    noPay: string;
  };
  discovery: {
    title: string;
    intro: string;
    publicTitle: string;
    publicBody: string;
    signedTitle: string;
    signedBody: string;
    examples: string[];
    exampleHeading: string;
    prefs: string;
    noRank: string;
    explore: string;
  };
  audiences: {
    title: string;
    intro: string;
    items: Card[];
  };
  faq: {
    title: string;
    items: { q: string; a: string }[];
  };
  final: {
    title: string;
    body: string;
    individual: string;
    institution: string;
  };
  individuals: {
    title: string;
    body: string;
    primary: string;
    secondary: string;
    whoTitle: string;
    belongTitle: string;
    belongIntro: string;
    belong: string[];
    topics: Card[];
  };
  institutions: {
    title: string;
    body: string;
    primary: string;
    typesTitle: string;
    types: { id: 'organisation' | 'recruitment' | 'academic' | 'procurement'; name: string; points: string[] }[];
    stepsTitle: string;
    steps: Card[];
    guardTitle: string;
    guards: string[];
    freeNote: string;
  };
  explore: {
    banner: string;
    signInPrompt: string;
  };
  register: {
    title: string;
    intro: string;
    simulated: string;
    stepLabel: string;
    steps: string[];
    accountTitle: string;
    nameLabel: string;
    emailLabel: string;
    demoName: string;
    demoEmail: string;
    continue: string;
    cvTitle: string;
    cvBody: string;
    cvButton: string;
    manualButton: string;
    visibilityTitle: string;
    visibilityBody: string;
    alreadyHave: string;
    back: string;
    note: string;
    nameRequired: string;
    emailInvalid: string;
    returningTitle: string;
    returningBody: string;
    returningActive: string;
    returningDraft: string;
    returningOther: string;
    slotTitle: string;
    slotBody: string;
    slotReplace: string;
    slotCancel: string;
    createdAs: string;
  };
  institutionReg: {
    title: string;
    intro: string;
    simulated: string;
    stepLabel: string;
    steps: string[];
    selectType: string;
    findTitle: string;
    findBody: string;
    directory: string;
    claimed: string;
    unclaimed: string;
    registerNew: string;
    registerNewBody: string;
    authorityTitle: string;
    authorityBody: string[];
    workspaceTitle: string;
    workspaceBody: string;
    enter: string;
    next: string;
    back: string;
    selected: string;
    authorisedAs: string;
    notAuthority: string;
    differs: string;
    newName: string;
  };
  signIn: {
    title: string;
    intro: string;
    simulated: string;
    individualsTitle: string;
    institutionsTitle: string;
    operatorTitle: string;
    returning: string;
    createInstead: string;
  };
  footer: {
    tagline: string;
    free: string;
    simulation: string;
    explore: string;
    privacy: string;
  };
  breadcrumb: { back: string };
}

const en: PublicCopy = {
  nav: {
    home: 'Home',
    how: 'How it works',
    individuals: 'For individuals',
    institutions: 'For institutions',
    explore: 'Explore passports',
    signIn: 'Sign in',
    create: 'Create free Work Passport',
    menu: 'Menu',
    closeMenu: 'Close menu',
    primaryLabel: 'Primary',
    langLabel: 'Language',
    demoTools: 'Prototype controls',
    demoNote: 'For testing only. Not part of the public website.',
    demoHide: 'Hide',
    demoShow: 'Show prototype controls',
  },
  hero: {
    title: 'Your work deserves a passport.',
    body: 'Bring your experience, projects and qualifications together in one Work Passport. Build evidence around your work, connect with people who can confirm it, and get discovered for opportunities that fit your experience.',
    primary: 'Create your free Work Passport',
    secondary: 'See how it works',
    institution: 'Represent an institution? Get started free',
    support: 'Free to create. Yours to manage. Share when you choose.',
    exampleLabel: 'Example Work Passport',
    exampleNote: 'Fictional person and organisations, shown for illustration.',
    openExample: 'Open the example passport',
    share: 'Share selected records',
    sectionWork: 'Work',
    sectionProject: 'Project',
    sectionQualification: 'Qualification',
    roleCedar: 'Regional Project Communications Specialist',
    orgCedar: 'Cedar Bridge Communications',
    datesCedar: 'Feb 2022 – Nov 2024',
    roleProject: 'Volunteer Communications Advisor',
    orgProject: 'Tanganyika Youth Literacy Initiative',
    datesProject: 'Mar – Oct 2023',
    roleQual: 'Certificate in Development Communications',
    orgQual: 'Horizon Skills Institute',
    datesQual: '2021',
    headline: 'Project Communications Specialist',
    place: 'Bujumbura, Burundi',
    statusConfirmed: 'Independently confirmed · organisation',
    statusDoc: 'Document-supported',
    statusSelf: 'Self-declared',
  },
  how: {
    title: 'From experience to trusted evidence',
    intro: 'Three steps. You stay in control of what is added, what is confirmed and what is shared.',
    steps: [
      {
        title: 'Build your passport',
        body: 'Add your work, projects and qualifications, including freelance, consultancy and volunteer experience.',
      },
      {
        title: 'Strengthen your records',
        body: 'Add supporting evidence and invite relevant employers, clients, colleagues or institutions to confirm specific records.',
      },
      {
        title: 'Connect and share',
        body: 'Share your passport, discover relevant people and respond to opportunities or collaboration enquiries.',
      },
    ],
    cta: 'Create your free Work Passport',
  },
  benefits: {
    title: 'Be discovered. Build trust. Collaborate.',
    intro: 'What a Work Passport can do for you.',
    cards: [
      {
        title: 'Find opportunities',
        body: 'Help employers, recruiters and potential clients understand your experience when they discover your public passport.',
      },
      {
        title: 'Find collaborators',
        body: 'Discover people with complementary skills and experience. Send a private enquiry about a project, consultancy or professional collaboration.',
      },
      {
        title: 'Build useful connections',
        body: 'Connect with former colleagues, supervisors, clients and classmates. Confirm the professional relationship when both people agree.',
      },
      {
        title: 'Confirm work together',
        body: 'Invite someone with direct knowledge of your work to confirm a specific record. You can also respond to relevant requests from people you have worked with.',
      },
      {
        title: 'Keep your story current',
        body: 'Maintain your work history as your career develops, with control over what you share.',
      },
    ],
    cta: 'Build your free Work Passport',
    caution: 'coVouched does not promise matches, employment, introductions or verification. It gives you a clearer way to show your work.',
  },
  collab: {
    title: 'Confirm work together',
    example:
      'A consultant and a project colleague work together on an assignment. Each adds their own role to their Work Passport. They can request a professional connection and ask the other person to confirm the specific work they directly observed.',
    points: [
      'A connection requires acceptance.',
      'A connection alone does not verify work.',
      'Each confirmation relates to a specific record and scope.',
      'A colleague can confirm only what they personally know.',
      'Institutional confirmation requires appropriate authority.',
      'Verification, endorsement and recommendation are distinct.',
      'A person can decline or request clarification.',
      'There are no public connection counts or popularity scores.',
    ],
    demoLabel: 'Illustrative example · not live data',
    demoIntro: 'Walk through the idea with two fictional professionals. Nothing here is saved or sent.',
    steps: [
      {
        title: 'Each adds their own role',
        body: 'Amina and Joseph each record their part of a shared assignment in their own Work Passport.',
        action: 'Amina requests a connection',
      },
      {
        title: 'Joseph accepts the connection',
        body: 'A connection needs both people to agree. It does not verify anything yet.',
        action: 'Joseph accepts',
      },
      {
        title: 'Amina asks Joseph to confirm one record',
        body: 'The request names a specific record and the facts Joseph can speak to, such as role and dates.',
        action: 'Send the confirmation request',
      },
      {
        title: 'Joseph chooses how to respond',
        body: 'Joseph confirms only what he personally observed, asks for clarification, or declines.',
        action: '',
      },
    ],
    responses: { confirm: 'Confirm this scope', clarify: 'Request clarification', decline: 'Decline' },
    outcomes: {
      confirm:
        'That one record now shows a peer confirmation from Joseph, limited to the scope he confirmed. Other records are unchanged, and this does not raise any trust rating.',
      clarify: 'Amina is asked to clarify. The record stays as it was until Joseph can respond.',
      decline: 'The record stays as it was. Declining is a normal outcome and is not shown as a penalty.',
    },
    reset: 'Start again',
    note: 'After you sign in, the same flow uses the Connections and Requests screens.',
  },
  evidence: {
    title: 'Clear evidence. Personal control.',
    intro: 'Each record in a Work Passport shows its own evidence status, so people can see what is behind it.',
    labels: [
      { title: 'Self-declared', body: 'Information entered by the passport owner.' },
      { title: 'Document-supported', body: 'Supporting documents are attached to the record.' },
      {
        title: 'Independently confirmed',
        body: 'An identifiable source has confirmed the specific record within their scope of knowledge or authority.',
      },
    ],
    peerOrg:
      'Where relevant, confirmation by a peer is shown separately from confirmation by an organisation acting within its authority.',
    caveat:
      'Evidence can be incomplete, disputed, expired or need renewed confirmation. A Work Passport never claims that every record is verified.',
    privacyTitle: 'Your passport is yours',
    privacyBody: 'Choose what to make public and respond to requests for access to private records.',
    freeTitle: 'Free to participate',
    freeBody: 'Creating a Work Passport is free. Standard verification and authorised basic participation are free.',
    noPay: 'Payment never improves verification status, credibility or organic discovery ranking.',
  },
  discovery: {
    title: 'Discovery that explains itself',
    intro: 'Public search and personal suggestions are separate, and suggestions always say why they appear.',
    publicTitle: 'Public search',
    publicBody: 'Uses the information people have chosen to make public on their passports. Anyone can explore it.',
    signedTitle: 'Suggestions when signed in',
    signedBody:
      'Can use your declared professional interests, skills, availability and relevant professional context. They are kept apart from public search.',
    exampleHeading: 'Example reasons',
    examples: [
      'Suggested because you both work in public health communications.',
      'Suggested because your project needs match their logistics experience.',
      'Suggested because you share a confirmed project context.',
    ],
    prefs: 'You can switch behaviour-based suggestions on or off in your preferences.',
    noRank: 'No public rankings, follower counts, likes, feeds, hidden reputation scores or paid visibility.',
    explore: 'Explore public passports',
  },
  audiences: {
    title: 'Your experience can start anywhere',
    intro: 'coVouched recognises formal employment and the many other ways people build experience.',
    items: [
      { title: 'Employees and job seekers', body: 'Keep roles, evidence and confirmations ready for the next application.' },
      { title: 'Consultants and freelancers', body: 'Show assignments and clients, and let the people you worked with confirm the parts they know.' },
      { title: 'Students and graduates', body: 'Include internships, projects and qualifications from the start.' },
      { title: 'Project professionals', body: 'Record project roles across organisations and teams, and find complementary collaborators.' },
      { title: 'Entrepreneurs and volunteers', body: 'Give founding work, community roles and volunteering a place alongside paid roles.' },
    ],
  },
  faq: {
    title: 'Questions, answered plainly',
    items: [
      {
        q: 'What is a Work Passport?',
        a: 'A Work Passport is your own portable record of work, projects and qualifications. Each record can carry supporting evidence and attributable confirmation.',
      },
      { q: 'Is creating one free?', a: 'Yes. Creating a Work Passport is free, and so are standard verification and authorised basic participation.' },
      {
        q: 'Is every record automatically verified?',
        a: 'No. Each record shows its own status: self-declared, document-supported or independently confirmed. Many records will be self-declared, and that is fine.',
      },
      {
        q: 'Can I add freelance or volunteer experience?',
        a: 'Yes. Consultancy, contracts, freelance work, projects, internships, entrepreneurship, volunteering and learning all belong in a Work Passport.',
      },
      {
        q: 'Can I invite a colleague to confirm a record?',
        a: 'Yes. You invite someone with direct knowledge to confirm a specific record. They can confirm what they know, ask for clarification or decline.',
      },
      {
        q: 'Does connecting with someone verify my work?',
        a: 'No. A connection only records a professional relationship that both people accepted. Confirmation is a separate step about a specific record.',
      },
      {
        q: 'How can I be found for collaborations?',
        a: 'Make the records you choose public and set your availability. People can then send you a private enquiry, which you can accept or decline.',
      },
      {
        q: 'Who can see my information?',
        a: 'You choose. Public records can appear in public search. Private records stay private, and you respond to requests for access.',
      },
      {
        q: 'Can institutions use coVouched for free?',
        a: 'Institutions can get started free and carry out the tasks they are authorised to do. Available tools depend on the institution’s role and permissions.',
      },
      {
        q: 'Does this replace my CV?',
        a: 'No. Your CV can still introduce you. Your Work Passport lets people explore the supporting records and confirmation behind it.',
      },
    ],
  },
  final: {
    title: 'Your next opportunity starts with your work story.',
    body: 'Create your free Work Passport, bring your experience together and make it easier for the right people to discover your work.',
    individual: 'Create free Work Passport',
    institution: 'Get started as an institution',
  },
  individuals: {
    title: 'Take your professional story with you.',
    body: 'Create a free Work Passport to keep your experience and qualifications in one place. Build evidence over time, share selected records and connect with people who can help you explore your next opportunity.',
    primary: 'Create your free Work Passport',
    secondary: 'Explore an example passport',
    whoTitle: 'Built for different working lives',
    belongTitle: 'What belongs in a Work Passport',
    belongIntro: 'Anything that is part of your working story.',
    belong: [
      'Employment and contracts',
      'Consultancy and freelance work',
      'Projects and internships',
      'Entrepreneurship',
      'Volunteering',
      'Learning and qualifications',
    ],
    topics: [
      {
        title: 'How record verification works',
        body: 'Every record starts as self-declared. You can attach documents, and invite a source to confirm the record. The record then shows exactly what was confirmed and by whom.',
      },
      {
        title: 'How to invite a verifier',
        body: 'Open a record, choose who knows the work, and pick which facts they can speak to. They receive a scoped request and can confirm, ask for clarification or decline.',
      },
      {
        title: 'How professional connections work',
        body: 'You can request a connection with someone you worked with. It only exists once they accept, and it does not verify any record.',
      },
      {
        title: 'How collaboration enquiries work',
        body: 'Find people with complementary experience and send a private enquiry about a project or consultancy. The other person decides whether to respond. Signing in is required.',
      },
      {
        title: 'How relevant suggestions are generated',
        body: 'Suggestions use information you have declared, such as interests, skills and availability, and always show the reason. You can turn behaviour-based suggestions off.',
      },
      {
        title: 'How visibility and sharing work',
        body: 'Choose what is public and what is private, record by record. Share selected records with an institution or collaborator, and revoke access when you want.',
      },
    ],
  },
  institutions: {
    title: 'Find and review work evidence with greater clarity.',
    body: 'coVouched helps institutions discover relevant Work Passports, confirm records within their authority and review evidence for recruitment, partnerships and procurement.',
    primary: 'Get started free as an institution',
    typesTitle: 'Four kinds of institution',
    types: [
      {
        id: 'organisation',
        name: 'Organisation',
        points: ['HR discovery and shortlisting', 'Role-based evaluation', 'Authorised verification of work records'],
      },
      {
        id: 'recruitment',
        name: 'Recruitment Agency',
        points: ['Discover relevant passports', 'Prepare client shortlists', 'Review evidence and share authorised summaries'],
      },
      {
        id: 'academic',
        name: 'Academic Institution',
        points: ['Review qualification verification requests', 'Issue authorised academic records', 'Manage institutional partnerships'],
      },
      {
        id: 'procurement',
        name: 'Procurement Agency',
        points: ['Review submitted nominees and evidence', 'Evaluate against assignment requirements', 'Preserve separate bidder assessments'],
      },
    ],
    stepsTitle: 'How institutions get started',
    steps: [
      { title: 'Select institution type', body: 'Choose the kind of institution you represent.' },
      { title: 'Find or register the institution', body: 'Look for an existing directory entry or register a new one.' },
      { title: 'Establish representative authority', body: 'Show that you are authorised to act for the institution. It is reviewed before anything is enabled.' },
      { title: 'Enter the authorised workspace', body: 'You see only the tools your institution type and role allow.' },
    ],
    guardTitle: 'What to expect',
    guards: [
      'A directory entry does not grant authority. Authority is established separately and can be limited or withdrawn.',
      'Access to candidate records depends on what each person has chosen to share. It is never unrestricted.',
      'Private bid information is never visible to other parties.',
    ],
    freeNote: 'Institutions can get started free and carry out the tasks they are authorised to do.',
  },
  explore: {
    banner: 'You are viewing public information only. Sign in to send a private enquiry or request a connection.',
    signInPrompt: 'Sign in to contact',
  },
  register: {
    title: 'Create your free Work Passport',
    intro: 'Three short steps: your account, a first draft, and who can see it.',
    simulated: 'Simulated registration. No real account is created and nothing leaves this browser.',
    stepLabel: 'Step',
    steps: ['Account', 'Draft your passport', 'Choose visibility'],
    accountTitle: 'Create your account',
    nameLabel: 'Full name',
    emailLabel: 'Email',
    demoName: 'Jeanne Habimana',
    demoEmail: 'jeanne.habimana@example.com',
    continue: 'Create account and continue',
    cvTitle: 'Start your draft',
    cvBody: 'Import a CV to create a draft you can review, or add records one by one. Nothing is public until you decide.',
    cvButton: 'Import a CV to draft records',
    manualButton: 'Add records manually',
    visibilityTitle: 'Choose visibility',
    visibilityBody: 'When your draft looks right, you preview it and choose whether your passport is activated as public or private. You can also share selected records by link later. Confirmation by other people is optional and can come afterwards.',
    alreadyHave: 'Already have a passport?',
    back: 'Back',
    note: 'Prototype only: your name and email stay in this browser and become the demo account. No password is needed and no email is sent.',
    nameRequired: 'Enter your full name.',
    emailInvalid: 'Enter a valid email address, for example name@example.com.',
    returningTitle: 'This email already has a demo account',
    returningBody: 'You do not need to register again.',
    returningActive: 'Continue to your workspace',
    returningDraft: 'Continue building your passport',
    returningOther: 'Use a different email',
    slotTitle: 'A different demo registration is already in progress',
    slotBody: 'This prototype keeps one new-registrant account at a time: {name}. You can keep it by signing in instead, or clear only that registration and start again. Other demo people are not affected.',
    slotReplace: 'Clear it and register as new',
    slotCancel: 'Keep it and go back',
    createdAs: 'Account created for',
  },
  institutionReg: {
    title: 'Get started as an institution',
    intro: 'Register or find your institution, then establish who may act for it.',
    simulated: 'Simulated onboarding. No real institution is registered and no authority is granted by this demo.',
    stepLabel: 'Step',
    steps: ['Type', 'Find or register', 'Authority', 'Workspace'],
    selectType: 'Which kind of institution do you represent?',
    findTitle: 'Find or register your institution',
    findBody: 'Look for an existing directory entry. Registering or finding an entry does not give you authority to act for it.',
    directory: 'Directory entries',
    claimed: 'Claimed in this demo',
    unclaimed: 'Unclaimed',
    registerNew: 'Register a new institution',
    registerNewBody: 'Add the institution to the directory. It starts unclaimed.',
    authorityTitle: 'Establish representative authority',
    authorityBody: [
      'A directory entry is only a listing. It does not grant authority.',
      'To act for an institution you submit a claim with supporting evidence of your authority.',
      'The claim is reviewed. Until it is approved you cannot verify records, issue records or see institutional tools.',
      'Authority is scoped to your role and can be limited, suspended or withdrawn.',
    ],
    workspaceTitle: 'Enter the authorised workspace',
    workspaceBody:
      'For this prototype, authorisation is simulated by entering as a fictional representative who already holds the right role. You will only see that institution’s workspace.',
    enter: 'Enter the authorised workspace',
    next: 'Continue',
    back: 'Back',
    selected: 'Selected',
    authorisedAs: 'You will enter as',
    notAuthority: 'Listing only. Authority is established separately.',
    differs: 'Prototype note: this demo grants no authority for your selection. To show the authorised workspace, it enters as the fictional representative below.',
    newName: 'Institution name',
  },
  signIn: {
    title: 'Sign in',
    intro: 'Choose a demo persona to continue. This simulates signing in; there are no real passwords.',
    simulated: 'Prototype sign-in using fictional people.',
    individualsTitle: 'Individuals',
    institutionsTitle: 'Institution representatives',
    operatorTitle: 'Platform',
    returning: 'After you sign in, you will return to the passport you were viewing.',
    createInstead: 'New here? Create a free Work Passport',
  },
  footer: {
    tagline: 'Verified Work Platform',
    free: 'Creating a Work Passport is free. Yours to manage. Share when you choose.',
    simulation: 'Synthetic prototype. All people, organisations and records are fictional.',
    explore: 'Explore passports',
    privacy: 'Private by default. You choose what to make public.',
  },
  breadcrumb: { back: 'Back' },
};

const fr: PublicCopy = {
  nav: {
    home: 'Accueil',
    how: 'Comment ça marche',
    individuals: 'Pour les particuliers',
    institutions: 'Pour les institutions',
    explore: 'Explorer les passeports',
    signIn: 'Se connecter',
    create: 'Créer mon passeport gratuit',
    menu: 'Menu',
    closeMenu: 'Fermer le menu',
    primaryLabel: 'Navigation principale',
    langLabel: 'Langue',
    demoTools: 'Commandes du prototype',
    demoNote: 'Pour les tests uniquement. Ne fait pas partie du site public.',
    demoHide: 'Masquer',
    demoShow: 'Afficher les commandes du prototype',
  },
  hero: {
    title: 'Votre travail mérite un passeport.',
    body: 'Réunissez votre expérience, vos projets et vos qualifications dans un seul passeport professionnel. Constituez des preuves autour de votre travail, entrez en relation avec les personnes qui peuvent le confirmer et faites-vous découvrir pour des opportunités qui correspondent à votre parcours.',
    primary: 'Créer mon passeport professionnel gratuit',
    secondary: 'Voir comment ça marche',
    institution: 'Vous représentez une institution ? Commencez gratuitement',
    support: 'Gratuit à créer. Géré par vous. Partagé quand vous le décidez.',
    exampleLabel: 'Exemple de passeport professionnel',
    exampleNote: 'Personne et organisations fictives, présentées à titre d’illustration.',
    openExample: 'Ouvrir le passeport d’exemple',
    share: 'Partager les éléments sélectionnés',
    sectionWork: 'Expérience',
    sectionProject: 'Projet',
    sectionQualification: 'Qualification',
    roleCedar: 'Spécialiste régionale en communication de projet',
    orgCedar: 'Cedar Bridge Communications',
    datesCedar: 'févr. 2022 – nov. 2024',
    roleProject: 'Conseillère bénévole en communication',
    orgProject: 'Tanganyika Youth Literacy Initiative',
    datesProject: 'mars – oct. 2023',
    roleQual: 'Certificat en communication pour le développement',
    orgQual: 'Horizon Skills Institute',
    datesQual: '2021',
    headline: 'Spécialiste en communication de projet',
    place: 'Bujumbura, Burundi',
    statusConfirmed: 'Confirmé indépendamment · organisation',
    statusDoc: 'Appuyé par des documents',
    statusSelf: 'Déclaré par la personne',
  },
  how: {
    title: 'De l’expérience à une preuve fiable',
    intro: 'Trois étapes. Vous gardez la maîtrise de ce qui est ajouté, confirmé et partagé.',
    steps: [
      {
        title: 'Constituez votre passeport',
        body: 'Ajoutez votre travail, vos projets et vos qualifications, y compris les missions freelance, de conseil et de bénévolat.',
      },
      {
        title: 'Renforcez vos éléments',
        body: 'Ajoutez des preuves et invitez des employeurs, clients, collègues ou institutions concernés à confirmer des éléments précis.',
      },
      {
        title: 'Échangez et partagez',
        body: 'Partagez votre passeport, découvrez des personnes pertinentes et répondez aux opportunités ou aux demandes de collaboration.',
      },
    ],
    cta: 'Créer mon passeport professionnel gratuit',
  },
  benefits: {
    title: 'Soyez repéré. Gagnez en confiance. Collaborez.',
    intro: 'Ce qu’un passeport professionnel peut faire pour vous.',
    cards: [
      {
        title: 'Trouver des opportunités',
        body: 'Aidez les employeurs, les recruteurs et les clients potentiels à comprendre votre expérience lorsqu’ils découvrent votre passeport public.',
      },
      {
        title: 'Trouver des collaborateurs',
        body: 'Découvrez des personnes aux compétences et expériences complémentaires. Envoyez une demande privée pour un projet, une mission de conseil ou une collaboration professionnelle.',
      },
      {
        title: 'Créer des liens utiles',
        body: 'Retrouvez d’anciens collègues, responsables, clients et camarades. Confirmez la relation professionnelle lorsque les deux personnes sont d’accord.',
      },
      {
        title: 'Confirmer le travail ensemble',
        body: 'Invitez une personne qui connaît directement votre travail à confirmer un élément précis. Vous pouvez aussi répondre aux demandes pertinentes de personnes avec qui vous avez travaillé.',
      },
      {
        title: 'Garder votre parcours à jour',
        body: 'Tenez votre parcours professionnel à jour au fil de votre carrière, en maîtrisant ce que vous partagez.',
      },
    ],
    cta: 'Constituer mon passeport gratuit',
    caution: 'coVouched ne promet ni mise en relation, ni emploi, ni présentation, ni vérification. Il vous donne un moyen plus clair de montrer votre travail.',
  },
  collab: {
    title: 'Confirmer le travail ensemble',
    example:
      'Une consultante et un collègue de projet travaillent ensemble sur une mission. Chacun ajoute son propre rôle à son passeport professionnel. Ils peuvent demander une relation professionnelle et se demander mutuellement de confirmer le travail précis qu’ils ont directement observé.',
    points: [
      'Une relation professionnelle nécessite une acceptation.',
      'Une relation seule ne vérifie pas le travail.',
      'Chaque confirmation porte sur un élément et un périmètre précis.',
      'Un collègue ne peut confirmer que ce qu’il connaît personnellement.',
      'La confirmation institutionnelle exige l’autorité appropriée.',
      'Vérification, appui à une compétence et recommandation sont trois actions distinctes.',
      'Une personne peut refuser ou demander des précisions.',
      'Aucun compteur public de relations ni score de popularité.',
    ],
    demoLabel: 'Exemple illustratif · pas de données réelles',
    demoIntro: 'Parcourez l’idée avec deux professionnels fictifs. Rien n’est enregistré ni envoyé.',
    steps: [
      {
        title: 'Chacun ajoute son propre rôle',
        body: 'Amina et Joseph enregistrent chacun leur part d’une mission commune dans leur propre passeport.',
        action: 'Amina demande une relation',
      },
      {
        title: 'Joseph accepte la relation',
        body: 'Une relation exige l’accord des deux personnes. Elle ne vérifie encore rien.',
        action: 'Joseph accepte',
      },
      {
        title: 'Amina demande à Joseph de confirmer un élément',
        body: 'La demande désigne un élément précis et les faits dont Joseph peut témoigner, comme le rôle et les dates.',
        action: 'Envoyer la demande de confirmation',
      },
      {
        title: 'Joseph choisit sa réponse',
        body: 'Joseph confirme uniquement ce qu’il a personnellement observé, demande des précisions ou refuse.',
        action: '',
      },
    ],
    responses: { confirm: 'Confirmer ce périmètre', clarify: 'Demander des précisions', decline: 'Refuser' },
    outcomes: {
      confirm:
        'Cet élément affiche désormais une confirmation d’un collègue, Joseph, limitée au périmètre confirmé. Les autres éléments restent inchangés et cela n’augmente aucune note de confiance.',
      clarify: 'Amina est invitée à préciser. L’élément reste inchangé jusqu’à la réponse de Joseph.',
      decline: 'L’élément reste inchangé. Un refus est un résultat normal et n’est pas présenté comme une sanction.',
    },
    reset: 'Recommencer',
    note: 'Après connexion, le même parcours utilise les écrans Relations et Demandes.',
  },
  evidence: {
    title: 'Des preuves claires. Vous gardez le contrôle.',
    intro: 'Chaque élément d’un passeport professionnel affiche son propre statut de preuve, pour que chacun voie ce qui le soutient.',
    labels: [
      { title: 'Déclaré par la personne', body: 'Information saisie par le titulaire du passeport.' },
      { title: 'Appuyé par des documents', body: 'Des documents justificatifs sont joints à l’élément.' },
      {
        title: 'Confirmé indépendamment',
        body: 'Une source identifiable a confirmé l’élément précis dans les limites de sa connaissance ou de son autorité.',
      },
    ],
    peerOrg:
      'Le cas échéant, la confirmation d’un collègue est présentée séparément de celle d’une organisation agissant dans le cadre de son autorité.',
    caveat:
      'Une preuve peut être incomplète, contestée, expirée ou nécessiter une nouvelle confirmation. Un passeport professionnel ne prétend jamais que tous les éléments sont vérifiés.',
    privacyTitle: 'Votre passeport vous appartient',
    privacyBody: 'Choisissez ce qui est public et répondez aux demandes d’accès à vos éléments privés.',
    freeTitle: 'Participation gratuite',
    freeBody: 'Créer un passeport professionnel est gratuit. La vérification standard et la participation de base autorisée sont gratuites.',
    noPay: 'Le paiement n’améliore jamais le statut de vérification, la crédibilité ni le classement naturel dans la découverte.',
  },
  discovery: {
    title: 'Une découverte qui s’explique',
    intro: 'La recherche publique et les suggestions personnelles sont séparées, et chaque suggestion indique pourquoi elle apparaît.',
    publicTitle: 'Recherche publique',
    publicBody: 'Utilise les informations que les personnes ont choisi de rendre publiques. Tout le monde peut l’explorer.',
    signedTitle: 'Suggestions une fois connecté',
    signedBody:
      'Peuvent utiliser vos centres d’intérêt professionnels déclarés, compétences, disponibilité et contexte professionnel pertinent. Elles restent séparées de la recherche publique.',
    exampleHeading: 'Exemples de raisons',
    examples: [
      'Suggéré parce que vous travaillez tous deux dans la communication en santé publique.',
      'Suggéré parce que les besoins de votre projet correspondent à leur expérience en logistique.',
      'Suggéré parce que vous partagez un contexte de projet confirmé.',
    ],
    prefs: 'Vous pouvez activer ou désactiver les suggestions fondées sur le comportement dans vos préférences.',
    noRank: 'Pas de classements publics, de nombre d’abonnés, de mentions « j’aime », de fil d’actualité, de score de réputation caché ni de visibilité payante.',
    explore: 'Explorer les passeports publics',
  },
  audiences: {
    title: 'Votre expérience peut commencer n’importe où',
    intro: 'coVouched reconnaît l’emploi formel et les nombreuses autres façons de bâtir son expérience.',
    items: [
      { title: 'Salariés et personnes en recherche d’emploi', body: 'Gardez postes, preuves et confirmations prêts pour la prochaine candidature.' },
      { title: 'Consultants et freelances', body: 'Présentez missions et clients, et laissez les personnes avec qui vous avez travaillé confirmer ce qu’elles connaissent.' },
      { title: 'Étudiants et diplômés', body: 'Intégrez stages, projets et qualifications dès le départ.' },
      { title: 'Professionnels de projet', body: 'Enregistrez vos rôles de projet entre organisations et équipes, et trouvez des collaborateurs complémentaires.' },
      { title: 'Entrepreneurs et bénévoles', body: 'Donnez au travail de création, aux rôles communautaires et au bénévolat une place à côté des postes rémunérés.' },
    ],
  },
  faq: {
    title: 'Vos questions, des réponses simples',
    items: [
      {
        q: 'Qu’est-ce qu’un passeport professionnel ?',
        a: 'Un passeport professionnel est votre propre dossier portable de travail, de projets et de qualifications. Chaque élément peut porter des preuves et une confirmation attribuable.',
      },
      { q: 'Est-ce gratuit à créer ?', a: 'Oui. Créer un passeport professionnel est gratuit, de même que la vérification standard et la participation de base autorisée.' },
      {
        q: 'Chaque élément est-il automatiquement vérifié ?',
        a: 'Non. Chaque élément affiche son propre statut : déclaré, appuyé par des documents ou confirmé indépendamment. Beaucoup d’éléments seront simplement déclarés, et c’est normal.',
      },
      {
        q: 'Puis-je ajouter du freelance ou du bénévolat ?',
        a: 'Oui. Conseil, contrats, freelance, projets, stages, entrepreneuriat, bénévolat et formation ont leur place dans un passeport professionnel.',
      },
      {
        q: 'Puis-je inviter un collègue à confirmer un élément ?',
        a: 'Oui. Vous invitez une personne qui connaît directement le travail à confirmer un élément précis. Elle peut confirmer ce qu’elle sait, demander des précisions ou refuser.',
      },
      {
        q: 'Me connecter à quelqu’un vérifie-t-il mon travail ?',
        a: 'Non. Une relation enregistre seulement un lien professionnel accepté par les deux personnes. La confirmation est une étape distincte qui porte sur un élément précis.',
      },
      {
        q: 'Comment être trouvé pour des collaborations ?',
        a: 'Rendez publics les éléments de votre choix et indiquez votre disponibilité. Vous pouvez alors recevoir une demande privée, que vous acceptez ou refusez.',
      },
      {
        q: 'Qui peut voir mes informations ?',
        a: 'C’est vous qui décidez. Les éléments publics peuvent apparaître dans la recherche publique. Les éléments privés restent privés et vous répondez aux demandes d’accès.',
      },
      {
        q: 'Les institutions peuvent-elles utiliser coVouched gratuitement ?',
        a: 'Les institutions peuvent démarrer gratuitement et réaliser les tâches pour lesquelles elles sont autorisées. Les outils disponibles dépendent du rôle et des permissions de l’institution.',
      },
      {
        q: 'Est-ce que cela remplace mon CV ?',
        a: 'Non. Votre CV peut toujours vous présenter. Votre passeport permet d’explorer les éléments justificatifs et les confirmations qui le soutiennent.',
      },
    ],
  },
  final: {
    title: 'Votre prochaine opportunité commence par votre parcours.',
    body: 'Créez votre passeport professionnel gratuit, réunissez votre expérience et facilitez la découverte de votre travail par les bonnes personnes.',
    individual: 'Créer mon passeport gratuit',
    institution: 'Commencer en tant qu’institution',
  },
  individuals: {
    title: 'Emportez votre parcours professionnel avec vous.',
    body: 'Créez un passeport professionnel gratuit pour garder votre expérience et vos qualifications au même endroit. Constituez des preuves au fil du temps, partagez des éléments choisis et entrez en relation avec des personnes qui peuvent vous aider à envisager votre prochaine opportunité.',
    primary: 'Créer mon passeport professionnel gratuit',
    secondary: 'Explorer un passeport d’exemple',
    whoTitle: 'Pensé pour des parcours variés',
    belongTitle: 'Ce que contient un passeport professionnel',
    belongIntro: 'Tout ce qui fait partie de votre parcours de travail.',
    belong: [
      'Emplois et contrats',
      'Conseil et travail freelance',
      'Projets et stages',
      'Entrepreneuriat',
      'Bénévolat',
      'Formation et qualifications',
    ],
    topics: [
      {
        title: 'Comment fonctionne la vérification d’un élément',
        body: 'Chaque élément commence comme déclaré. Vous pouvez joindre des documents et inviter une source à le confirmer. L’élément indique alors précisément ce qui a été confirmé et par qui.',
      },
      {
        title: 'Comment inviter un vérificateur',
        body: 'Ouvrez un élément, choisissez qui connaît le travail et indiquez les faits dont cette personne peut témoigner. Elle reçoit une demande ciblée et peut confirmer, demander des précisions ou refuser.',
      },
      {
        title: 'Comment fonctionnent les relations professionnelles',
        body: 'Vous pouvez demander une relation avec une personne avec qui vous avez travaillé. Elle n’existe qu’une fois acceptée et ne vérifie aucun élément.',
      },
      {
        title: 'Comment fonctionnent les demandes de collaboration',
        body: 'Trouvez des personnes à l’expérience complémentaire et envoyez une demande privée pour un projet ou une mission. L’autre personne décide de répondre ou non. La connexion est requise.',
      },
      {
        title: 'Comment les suggestions pertinentes sont générées',
        body: 'Les suggestions utilisent les informations que vous avez déclarées, comme vos intérêts, compétences et disponibilité, et indiquent toujours la raison. Vous pouvez désactiver les suggestions fondées sur le comportement.',
      },
      {
        title: 'Comment fonctionnent la visibilité et le partage',
        body: 'Choisissez ce qui est public ou privé, élément par élément. Partagez des éléments choisis avec une institution ou un collaborateur, et retirez l’accès quand vous le souhaitez.',
      },
    ],
  },
  institutions: {
    title: 'Trouvez et examinez les preuves de travail avec plus de clarté.',
    body: 'coVouched aide les institutions à découvrir des passeports professionnels pertinents, à confirmer des éléments dans le cadre de leur autorité et à examiner des preuves pour le recrutement, les partenariats et les marchés publics.',
    primary: 'Commencer gratuitement en tant qu’institution',
    typesTitle: 'Quatre types d’institutions',
    types: [
      {
        id: 'organisation',
        name: 'Organisation',
        points: ['Découverte RH et présélection', 'Évaluation selon le poste', 'Vérification autorisée des éléments de travail'],
      },
      {
        id: 'recruitment',
        name: 'Agence de recrutement',
        points: ['Découvrir des passeports pertinents', 'Préparer des présélections pour les clients', 'Examiner les preuves et partager des synthèses autorisées'],
      },
      {
        id: 'academic',
        name: 'Institution académique',
        points: ['Examiner les demandes de vérification de qualification', 'Délivrer des titres académiques autorisés', 'Gérer les partenariats institutionnels'],
      },
      {
        id: 'procurement',
        name: 'Agence de marchés publics',
        points: ['Examiner les candidats proposés et leurs preuves', 'Évaluer selon les exigences de la mission', 'Conserver des évaluations séparées par soumissionnaire'],
      },
    ],
    stepsTitle: 'Comment les institutions démarrent',
    steps: [
      { title: 'Sélectionner le type d’institution', body: 'Choisissez le type d’institution que vous représentez.' },
      { title: 'Trouver ou enregistrer l’institution', body: 'Cherchez une fiche existante dans l’annuaire ou enregistrez-en une nouvelle.' },
      { title: 'Établir l’autorité de représentation', body: 'Montrez que vous êtes autorisé à agir pour l’institution. Elle est examinée avant toute activation.' },
      { title: 'Entrer dans l’espace autorisé', body: 'Vous ne voyez que les outils permis par votre type d’institution et votre rôle.' },
    ],
    guardTitle: 'À savoir',
    guards: [
      'Une fiche d’annuaire ne confère aucune autorité. L’autorité est établie séparément et peut être limitée ou retirée.',
      'L’accès aux dossiers des candidats dépend de ce que chaque personne a choisi de partager. Il n’est jamais illimité.',
      'Les informations privées d’une offre ne sont jamais visibles par d’autres parties.',
    ],
    freeNote: 'Les institutions peuvent démarrer gratuitement et réaliser les tâches pour lesquelles elles sont autorisées.',
  },
  explore: {
    banner: 'Vous consultez uniquement des informations publiques. Connectez-vous pour envoyer une demande privée ou demander une relation.',
    signInPrompt: 'Se connecter pour contacter',
  },
  register: {
    title: 'Créer mon passeport professionnel gratuit',
    intro: 'Trois courtes étapes : votre compte, un premier brouillon et qui peut le voir.',
    simulated: 'Inscription simulée. Aucun compte réel n’est créé et rien ne quitte ce navigateur.',
    stepLabel: 'Étape',
    steps: ['Compte', 'Brouillon du passeport', 'Choisir la visibilité'],
    accountTitle: 'Créer votre compte',
    nameLabel: 'Nom complet',
    emailLabel: 'E-mail',
    demoName: 'Jeanne Habimana',
    demoEmail: 'jeanne.habimana@example.com',
    continue: 'Créer le compte et continuer',
    cvTitle: 'Commencer votre brouillon',
    cvBody: 'Importez un CV pour créer un brouillon à relire, ou ajoutez les éléments un par un. Rien n’est public tant que vous ne l’avez pas décidé.',
    cvButton: 'Importer un CV pour créer des brouillons',
    manualButton: 'Ajouter des éléments manuellement',
    visibilityTitle: 'Choisir la visibilité',
    visibilityBody: 'Quand votre brouillon vous convient, vous le prévisualisez et choisissez d’activer votre passeport en public ou en privé. Vous pourrez aussi partager des éléments choisis par lien plus tard. La confirmation par d’autres personnes est facultative et peut venir ensuite.',
    alreadyHave: 'Vous avez déjà un passeport ?',
    back: 'Retour',
    note: 'Prototype uniquement : votre nom et votre e-mail restent dans ce navigateur et deviennent le compte de démonstration. Aucun mot de passe n’est demandé et aucun e-mail n’est envoyé.',
    nameRequired: 'Saisissez votre nom complet.',
    emailInvalid: 'Saisissez une adresse e-mail valide, par exemple nom@example.com.',
    returningTitle: 'Cet e-mail a déjà un compte de démonstration',
    returningBody: 'Inutile de vous réinscrire.',
    returningActive: 'Continuer vers votre espace',
    returningDraft: 'Continuer à constituer votre passeport',
    returningOther: 'Utiliser un autre e-mail',
    slotTitle: 'Une autre inscription de démonstration est déjà en cours',
    slotBody: 'Ce prototype garde un seul compte de nouvelle inscription à la fois : {name}. Vous pouvez le conserver en vous connectant, ou effacer uniquement cette inscription et recommencer. Les autres personnes de démonstration ne sont pas touchées.',
    slotReplace: 'L’effacer et m’inscrire',
    slotCancel: 'La conserver et revenir',
    createdAs: 'Compte créé pour',
  },
  institutionReg: {
    title: 'Commencer en tant qu’institution',
    intro: 'Trouvez ou enregistrez votre institution, puis établissez qui peut agir pour elle.',
    simulated: 'Inscription simulée. Aucune institution réelle n’est enregistrée et cette démo n’accorde aucune autorité.',
    stepLabel: 'Étape',
    steps: ['Type', 'Trouver ou enregistrer', 'Autorité', 'Espace de travail'],
    selectType: 'Quel type d’institution représentez-vous ?',
    findTitle: 'Trouver ou enregistrer votre institution',
    findBody: 'Cherchez une fiche existante. Enregistrer ou trouver une fiche ne vous donne pas l’autorité d’agir pour elle.',
    directory: 'Fiches de l’annuaire',
    claimed: 'Revendiquée dans cette démo',
    unclaimed: 'Non revendiquée',
    registerNew: 'Enregistrer une nouvelle institution',
    registerNewBody: 'Ajoutez l’institution à l’annuaire. Elle commence non revendiquée.',
    authorityTitle: 'Établir l’autorité de représentation',
    authorityBody: [
      'Une fiche d’annuaire n’est qu’une inscription. Elle ne confère aucune autorité.',
      'Pour agir au nom d’une institution, vous soumettez une revendication accompagnée de preuves de votre autorité.',
      'La revendication est examinée. Tant qu’elle n’est pas approuvée, vous ne pouvez ni vérifier ni délivrer d’éléments, ni accéder aux outils institutionnels.',
      'L’autorité est limitée à votre rôle et peut être restreinte, suspendue ou retirée.',
    ],
    workspaceTitle: 'Entrer dans l’espace autorisé',
    workspaceBody:
      'Dans ce prototype, l’autorisation est simulée : vous entrez en tant que représentant fictif qui détient déjà le bon rôle. Vous ne verrez que l’espace de cette institution.',
    enter: 'Entrer dans l’espace autorisé',
    next: 'Continuer',
    back: 'Retour',
    selected: 'Sélectionné',
    authorisedAs: 'Vous entrerez en tant que',
    notAuthority: 'Inscription seulement. L’autorité est établie séparément.',
    differs: 'Note de prototype : cette démo n’accorde aucune autorité pour votre sélection. Pour montrer l’espace autorisé, elle entre avec le représentant fictif ci-dessous.',
    newName: 'Nom de l’institution',
  },
  signIn: {
    title: 'Se connecter',
    intro: 'Choisissez une personne de démonstration pour continuer. Cela simule la connexion ; il n’y a aucun mot de passe réel.',
    simulated: 'Connexion de prototype avec des personnes fictives.',
    individualsTitle: 'Particuliers',
    institutionsTitle: 'Représentants d’institutions',
    operatorTitle: 'Plateforme',
    returning: 'Après connexion, vous reviendrez au passeport que vous consultiez.',
    createInstead: 'Nouveau ici ? Créez un passeport professionnel gratuit',
  },
  footer: {
    tagline: 'Plateforme de travail vérifié',
    free: 'Créer un passeport professionnel est gratuit. Géré par vous. Partagé quand vous le décidez.',
    simulation: 'Prototype synthétique. Toutes les personnes, organisations et données sont fictives.',
    explore: 'Explorer les passeports',
    privacy: 'Privé par défaut. Vous choisissez ce qui devient public.',
  },
  breadcrumb: { back: 'Retour' },
};

export const PUBLIC_COPY: Record<Language, PublicCopy> = { en, fr };
