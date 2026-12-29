export interface BilingualString {
  en: string;
  nl: string;
}

export interface Stat {
  value: string;
  label: BilingualString;
}

export interface VireliLinks {
  site: string;
  ai: string;
}

export interface Personal {
  name: string;
  title: BilingualString;
  tagline: BilingualString;
  email: string;
  /** The public CV: no phone number in it. */
  cv: string;
  location: string;
  github: string;
  linkedin: string;
  twitter: string;
  virelio: VireliLinks;
  formspreeId: string;
  ga4Id: string;
  googleVerification: string;
  stats: Stat[];
  roles: {
    en: string[];
    nl: string[];
  };
}

export const personal: Personal = {
  name: "Omar Nassar",
  title: {
    en: "AI Engineer & Full Stack Developer",
    nl: "AI Engineer & Full Stack Developer",
  },
  tagline: {
    en: "I build AI that ships.",
    nl: "Ik bouw AI die levert.",
  },
  email: "omarnassar1127@gmail.com",
  cv: "/cv/Omar-Nassar-CV.pdf?v=6ee615d1",
  location: "Amsterdam, Netherlands",
  github: "https://github.com/OmarNassar1127",
  linkedin: "https://www.linkedin.com/in/omar-nassar-ai/",
  twitter: "https://twitter.com/GodelTrabuco69",
  virelio: {
    site: "https://virelio.nl",
    ai: "https://virelio.nl",
  },
  formspreeId: "mqaqryyn",
  ga4Id: "G-4YTLRETV9G",
  googleVerification: "vUsv3yVLQhObsRneuyy_X5bxPT9KXehRU3tHnKt_tYc",
  stats: [
    {
      value: "9,000+",
      label: {
        en: "Open-source downloads",
        nl: "Open-source downloads",
      },
    },
    {
      value: "50+",
      label: {
        en: "Systems Shipped",
        nl: "Systemen Opgeleverd",
      },
    },
    {
      value: "200+",
      label: {
        en: "Automations",
        nl: "Automatiseringen",
      },
    },
    {
      value: "7+",
      label: {
        en: "Years in Tech",
        nl: "Jaar in Tech",
      },
    },
  ],
  roles: {
    en: ["AI Agent Engineer", "Full Stack Developer", "Founder of Virelio"],
    nl: ["AI Agent Engineer", "Full Stack Developer", "Oprichter van Virelio"],
  },
};
