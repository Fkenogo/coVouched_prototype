import { Language } from '../domain';

export interface AuthCopy {
  register: {
    title: string;
    intro: string;
    simulated: string;
    nameLabel: string;
    emailLabel: string;
    passwordLabel: string;
    show: string;
    hide: string;
    reqTitle: string;
    reqLength: string;
    reqLetter: string;
    reqNumber: string;
    nameRequired: string;
    emailInvalid: string;
    passwordWeak: string;
    create: string;
    back: string;
    haveAccount: string;
    signIn: string;
    duplicateTitle: string;
    duplicateBody: string;
    slotTitle: string;
    slotBody: string;
    slotReplace: string;
    slotCancel: string;
    privacyNote: string;
  };
  signIn: {
    formTitle: string;
    simulated: string;
    email: string;
    password: string;
    submit: string;
    invalid: string;
    emailRequired: string;
    passwordRequired: string;
    noAccount: string;
    createAccount: string;
    demoTitle: string;
    demoNote: string;
  };
  welcome: {
    title: (first: string) => string;
    body: string;
    primary: string;
    secondary: string;
    accountReady: string;
    notCreated: string;
    whatTitle: string;
    whatItems: string[];
    privacy: string;
    howIntroTitle: string;
    howIntro: string;
    areas: { title: string; body: string }[];
    defaultsTitle: string;
    defaults: string[];
  };
}

export const AUTH_COPY: Record<Language, AuthCopy> = {
  en: {
    register: {
      title: 'Create your account',
      intro: 'Just your name, email and a password. You create your Work Passport afterwards, when you are ready.',
      simulated:
        'Simulated sign-up for this prototype. No real account is created, nothing leaves this browser and the password is never kept in readable form. Use a made-up password.',
      nameLabel: 'Full name',
      emailLabel: 'Email address',
      passwordLabel: 'Password',
      show: 'Show password',
      hide: 'Hide password',
      reqTitle: 'Your password needs',
      reqLength: 'At least 8 characters',
      reqLetter: 'At least one letter',
      reqNumber: 'At least one number',
      nameRequired: 'Enter your full name.',
      emailInvalid: 'Enter a valid email address, for example name@example.com.',
      passwordWeak: 'Choose a password that meets all the requirements.',
      create: 'Create account',
      back: 'Back to home',
      haveAccount: 'Already have an account?',
      signIn: 'Sign in',
      duplicateTitle: 'An account with this email already exists.',
      duplicateBody: 'Sign in instead, or use a different email address.',
      slotTitle: 'Another demo account is already registered',
      slotBody:
        'This prototype holds one newly registered account at a time: {name}. Sign in to keep using it, or clear only that account and register this one. Other demo people are not affected.',
      slotReplace: 'Clear it and create this account',
      slotCancel: 'Keep it',
      privacyNote: 'We do not ask for a date of birth, phone number, CV or work history here. Those come later, only if you create a Work Passport.',
    },
    signIn: {
      formTitle: 'Sign in to your account',
      simulated: 'Simulated sign-in for this prototype. Use the email and password you registered with here.',
      email: 'Email address',
      password: 'Password',
      submit: 'Sign in',
      invalid: 'The email or password is incorrect.',
      emailRequired: 'Enter your email address.',
      passwordRequired: 'Enter your password.',
      noAccount: 'New to coVouched?',
      createAccount: 'Create an account',
      demoTitle: 'Demo tooling: continue as a fictional person',
      demoNote: 'These shortcuts exist only for prototype review. They are not part of the product sign-in.',
    },
    welcome: {
      title: (f) => `Welcome, ${f}.`,
      body: 'Your account is ready. Create your Work Passport to bring your experience, qualifications and professional evidence together.',
      primary: 'Create your Work Passport',
      secondary: 'Explore how coVouched works',
      accountReady: 'Account ready',
      notCreated: 'No Work Passport yet. Nothing about your work is stored or shown to anyone.',
      whatTitle: 'What happens when you create it',
      whatItems: [
        'You add experience, projects and qualifications by importing a CV or entering them yourself.',
        'Everything starts private. You choose what, if anything, becomes public.',
        'Confirmation by other people is optional and can come later.',
      ],
      privacy: 'You can leave now and come back. Your account stays, and so does your choice about when to start.',
      howIntroTitle: 'One Work Passport that grows with your career',
      howIntro:
        'Instead of rewriting a CV for every opportunity, you keep one Work Passport. You add to it over time, and share the parts you choose when an opportunity arises.',
      areas: [
        {
          title: 'Employment history',
          body: 'Your roles, employers and dates in one place, entered by hand or brought in from a CV you already have.',
        },
        {
          title: 'Projects and practical experience',
          body: 'Consultancy, freelance, volunteer and project work count too, even when there was no employer.',
        },
        {
          title: 'Skills, qualifications and supporting evidence',
          body: 'Add what you can do and what you hold, and attach documents that back it up. Each record shows how well it is supported.',
        },
        {
          title: 'Sharing when opportunities arise',
          body: 'When you apply or are asked, you choose what to show, to whom and for how long. You can stop sharing at any time.',
        },
      ],
      defaultsTitle: 'You stay in control',
      defaults: [
        'Everything starts private. Nothing is public until you choose.',
        'Confirmation by someone who worked with you is optional and is asked record by record. Records without it stay marked as self-declared.',
        'coVouched never says a record is verified unless it has been confirmed or supported.',
      ],
    },
  },
  fr: {
    register: {
      title: 'Créer votre compte',
      intro: 'Seulement votre nom, votre e-mail et un mot de passe. Vous créerez votre passeport professionnel ensuite, quand vous serez prêt.',
      simulated:
        'Inscription simulée pour ce prototype. Aucun compte réel n’est créé, rien ne quitte ce navigateur et le mot de passe n’est jamais conservé en clair. Utilisez un mot de passe inventé.',
      nameLabel: 'Nom complet',
      emailLabel: 'Adresse e-mail',
      passwordLabel: 'Mot de passe',
      show: 'Afficher le mot de passe',
      hide: 'Masquer le mot de passe',
      reqTitle: 'Votre mot de passe doit contenir',
      reqLength: 'Au moins 8 caractères',
      reqLetter: 'Au moins une lettre',
      reqNumber: 'Au moins un chiffre',
      nameRequired: 'Saisissez votre nom complet.',
      emailInvalid: 'Saisissez une adresse e-mail valide, par exemple nom@example.com.',
      passwordWeak: 'Choisissez un mot de passe qui respecte toutes les exigences.',
      create: 'Créer le compte',
      back: 'Retour à l’accueil',
      haveAccount: 'Vous avez déjà un compte ?',
      signIn: 'Se connecter',
      duplicateTitle: 'Un compte existe déjà avec cet e-mail.',
      duplicateBody: 'Connectez-vous, ou utilisez une autre adresse e-mail.',
      slotTitle: 'Un autre compte de démonstration est déjà enregistré',
      slotBody:
        'Ce prototype garde un seul compte nouvellement inscrit à la fois : {name}. Connectez-vous pour continuer avec lui, ou effacez uniquement ce compte et enregistrez celui-ci. Les autres personnes de démonstration ne sont pas touchées.',
      slotReplace: 'L’effacer et créer ce compte',
      slotCancel: 'Le conserver',
      privacyNote: 'Nous ne demandons ici ni date de naissance, ni téléphone, ni CV, ni parcours. Ces informations viennent plus tard, seulement si vous créez un passeport professionnel.',
    },
    signIn: {
      formTitle: 'Connexion à votre compte',
      simulated: 'Connexion simulée pour ce prototype. Utilisez l’e-mail et le mot de passe de votre inscription.',
      email: 'Adresse e-mail',
      password: 'Mot de passe',
      submit: 'Se connecter',
      invalid: 'L’e-mail ou le mot de passe est incorrect.',
      emailRequired: 'Saisissez votre adresse e-mail.',
      passwordRequired: 'Saisissez votre mot de passe.',
      noAccount: 'Nouveau sur coVouched ?',
      createAccount: 'Créer un compte',
      demoTitle: 'Outil de démonstration : continuer en tant que personne fictive',
      demoNote: 'Ces raccourcis servent uniquement à la revue du prototype. Ils ne font pas partie de la connexion du produit.',
    },
    welcome: {
      title: (f) => `Bienvenue, ${f}.`,
      body: 'Votre compte est prêt. Créez votre passeport professionnel pour réunir votre expérience, vos qualifications et vos preuves professionnelles.',
      primary: 'Créer votre passeport professionnel',
      secondary: 'Découvrir comment fonctionne coVouched',
      accountReady: 'Compte prêt',
      notCreated: 'Pas encore de passeport professionnel. Rien sur votre travail n’est enregistré ni montré à quiconque.',
      whatTitle: 'Ce qui se passe quand vous le créez',
      whatItems: [
        'Vous ajoutez expériences, projets et qualifications en important un CV ou en les saisissant vous-même.',
        'Tout commence en privé. Vous choisissez ce qui devient public, le cas échéant.',
        'La confirmation par d’autres personnes est facultative et peut venir plus tard.',
      ],
      privacy: 'Vous pouvez partir maintenant et revenir. Votre compte reste, et vous choisissez quand commencer.',
      howIntroTitle: 'Un seul passeport professionnel qui grandit avec votre carrière',
      howIntro:
        'Au lieu de réécrire un CV pour chaque opportunité, vous gardez un seul passeport professionnel. Vous l’enrichissez avec le temps et vous partagez les parties de votre choix quand une opportunité se présente.',
      areas: [
        {
          title: 'Parcours professionnel',
          body: 'Vos postes, employeurs et dates au même endroit, saisis à la main ou repris d’un CV que vous avez déjà.',
        },
        {
          title: 'Projets et expérience pratique',
          body: 'Le conseil, le travail indépendant, le bénévolat et les projets comptent aussi, même sans employeur.',
        },
        {
          title: 'Compétences, qualifications et preuves',
          body: 'Ajoutez ce que vous savez faire et ce que vous détenez, avec des documents à l’appui. Chaque fiche indique son niveau de justification.',
        },
        {
          title: 'Partage quand une opportunité se présente',
          body: 'Quand vous postulez ou qu’on vous le demande, vous choisissez ce que vous montrez, à qui et pour combien de temps. Vous pouvez arrêter de partager à tout moment.',
        },
      ],
      defaultsTitle: 'Vous gardez le contrôle',
      defaults: [
        'Tout commence en privé. Rien n’est public tant que vous ne le décidez pas.',
        'La confirmation par une personne avec qui vous avez travaillé est facultative et se demande fiche par fiche. Sans elle, une fiche reste « déclarée par la personne ».',
        'coVouched ne dit jamais qu’une fiche est vérifiée si elle n’a pas été confirmée ou étayée.',
      ],
    },
  },
};
