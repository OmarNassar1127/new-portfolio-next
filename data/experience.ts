export interface ExperienceEntry {
  id: number;
  year: string;
  period: {
    en: string;
    nl: string;
  };
  title: {
    en: string;
    nl: string;
  };
  subtitle: string;
  company: {
    en: string;
    nl: string;
  };
  /** Remix Icon class or image path */
  icon: string;
  /** Whether icon is a Remix Icon class (true) or image path (false) */
  iconType: 'remix' | 'image';
  /** Company website URL */
  companyUrl: string | null;
  color: string;
  technologies: string[];
  description: {
    en: string;
    nl: string;
  };
  current: boolean;
}

export const experienceData: ExperienceEntry[] = [
  {
    id: 1,
    year: "2017-2020",
    period: {
      en: "2017-2020",
      nl: "2017-2020",
    },
    title: {
      en: "Software Developer, Associate Degree",
      nl: "Software Developer, Associate Degree",
    },
    subtitle: "Frontend & Backend Development",
    company: {
      en: "Amstelland College",
      nl: "Amstelland College",
    },
    icon: "ri-graduation-cap-fill",
    iconType: "remix",
    companyUrl: null,
    color: "from-blue-500 to-blue-600",
    technologies: ["HTML/CSS", "JavaScript", "PHP", "MySQL", "C#", "WordPress"],
    description: {
      en: "Three years going deep on the fundamentals. The first half was frontend craft: HTML, CSS, and JavaScript until the browser felt like a familiar room. The second half flipped to backend: PHP, MySQL, and C#. Database schemas, CRUD operations, the unglamorous plumbing every real system runs on. The foundation everything else got stacked on top of.",
      nl: "Drie jaar diep duiken in de basis. De eerste helft was frontend-vakmanschap: HTML, CSS en JavaScript tot de browser voelde als een vertrouwde kamer. De tweede helft kantelde naar backend: PHP, MySQL en C#. Databaseschema's, CRUD-operaties, de onopvallende plumbing waar elk echt systeem op draait. Het fundament waar al het andere later bovenop kwam.",
    },
    current: false,
  },
  {
    id: 2,
    year: "2020-2021",
    period: {
      en: "2020-2021",
      nl: "2020-2021",
    },
    title: {
      en: "Frontend Developer",
      nl: "Frontend Ontwikkelaar",
    },
    subtitle: "Professional Start",
    company: {
      en: "CSDM",
      nl: "CSDM",
    },
    icon: "ri-code-box-fill",
    iconType: "remix",
    companyUrl: "https://www.csdigitalmedia.nl/",
    color: "from-green-500 to-green-600",
    technologies: ["ReactJS", "GraphQL", "Frontend Architecture"],
    description: {
      en: "Served as a front-end developer utilizing ReactJS and GraphQL. Gained valuable company insights through internship, then promoted to junior developer working with high-profile clients like Coca-Cola, Shell, and Schiphol.",
      nl: "Diende als front-end ontwikkelaar met ReactJS en GraphQL. Waardevolle bedrijfsinzichten opgedaan via stage, daarna gepromoveerd tot junior ontwikkelaar werkend met vooraanstaande klanten zoals Coca-Cola, Shell en Schiphol.",
    },
    current: false,
  },
  {
    id: 4,
    year: "2021-2023",
    period: {
      en: "2021-2023",
      nl: "2021-2023",
    },
    title: {
      en: "Product Manager",
      nl: "Product Manager",
    },
    subtitle: "Product & Team Lead",
    company: {
      en: "Bitsliced",
      nl: "Bitsliced",
    },
    icon: "ri-team-fill",
    iconType: "remix",
    companyUrl: null,
    color: "from-orange-500 to-orange-600",
    technologies: ["Product Strategy", "Roadmap", "Hiring", "Team Leadership"],
    description: {
      en: "Product manager for a platform for fractional ownership of real-world assets. Hired the developers, shipped the MVP in one month, owned the roadmap and priorities, and kept shareholders clear on scope and delivery.",
      nl: "Product manager van een platform voor gedeeld eigendom van echte bezittingen. De developers aangenomen, de MVP in één maand opgeleverd, verantwoordelijk voor roadmap en prioriteiten, en de aandeelhouders duidelijk gehouden over scope en oplevering.",
    },
    current: false,
  },
  {
    id: 5,
    year: "2023-Present",
    period: {
      en: "2023-Present",
      nl: "2023-Nu",
    },
    title: {
      en: "AI & Backend Engineer",
      nl: "AI & Backend Engineer",
    },
    subtitle: "AI, Voice, WhatsApp, Fraud",
    company: {
      en: "Vloto B.V.",
      nl: "Vloto B.V.",
    },
    icon: "ri-car-fill",
    iconType: "remix",
    companyUrl: "https://vloto.nl/",
    color: "from-teal-500 to-teal-600",
    technologies: [
      "Laravel",
      "LangChain",
      "OpenAI",
      "WhatsApp Business API",
      "ElevenLabs",
      "Voice AI",
      "Python",
      "MySQL",
    ],
    description: {
      en: "Leading multiple AI initiatives at Vloto. Some sit on the data side, pulling signal out of fleet, booking, and operations data to make sharper calls. Others sit on the user side, shipping features that move real metrics: the WhatsApp agent that resolved 55% of conversations, the in-app agent that followed it and resolves over 70%, for 10K+ active users, the voice AI for fleet and fine inquiries, a fraud-prevention layer that has caught €50K+ in invoice fraud before payout, and a computer-vision damage-triage system that locates, categorizes, and de-dupes user-submitted damage reports before they hit the ops queue. The work keeps expanding.",
      nl: "Meerdere AI-initiatieven leiden bij Vloto. Een deel zit aan de data-kant: signaal uit vloot-, boekings- en operationele data halen om scherpere keuzes te maken. Een ander deel aan de gebruikerskant: features bouwen die echt impact maken: de WhatsApp-agent die 55% van de gesprekken oploste, de in-app agent die daarna kwam en ruim 70% oplost, voor 10K+ actieve gebruikers, de voice AI voor vloot- en boetevragen, een fraudepreventielaag die €50K+ aan factuurfraude heeft gevangen vóór uitbetaling, en een computer-vision damage-triage systeem dat schadefoto's van gebruikers lokaliseert, categoriseert en dedupliceert vóór ze in de ops-wachtrij belanden. Het werk blijft uitbreiden.",
    },
    current: true,
  },
  {
    id: 6,
    year: "2023-Present",
    period: {
      en: "2023-Present",
      nl: "2023-Nu",
    },
    title: {
      en: "AI Engineer & Founder",
      nl: "AI Engineer & Founder",
    },
    subtitle: "Production AI Systems",
    company: {
      en: "Virelio Agency",
      nl: "Virelio Agency",
    },
    icon: "ri-robot-2-fill",
    iconType: "remix",
    companyUrl: "https://virelio.nl/",
    color: "from-purple-600 to-pink-600",
    technologies: [
      "LangChain",
      "RAG",
      "Multi-Agent Systems",
      "CrewAI",
      "GPT-4",
      "Qdrant",
      "Python",
      "Azure",
    ],
    description: {
      en: "Founded an AI agency delivering production-grade solutions for enterprises. Built Microsoft ecosystem integrations with Teams, SharePoint, and Outlook automation. Developed multi-agent workflows orchestrating complex business processes, enterprise RAG platforms achieving 95% accuracy on domain-specific queries, and medical compliance platforms reducing 3-month certification processes to 1 week. Shipped custom LLM integrations, intelligent document processing pipelines, and AI-powered analytics dashboards.",
      nl: "AI-bureau opgericht dat productie-klare oplossingen levert voor enterprises. Microsoft ecosystem integraties gebouwd met Teams, SharePoint en Outlook automatisering. Multi-agent workflows ontwikkeld die complexe bedrijfsprocessen orkestreren, enterprise RAG-platformen met 95% accuracy op domein-specifieke queries, en medische compliance platformen die 3-maanden certificeringsprocessen terugbrengen naar 1 week. Custom LLM-integraties, intelligente documentverwerkingspipelines en AI-aangedreven analytics dashboards opgeleverd.",
    },
    current: true,
  },
];
