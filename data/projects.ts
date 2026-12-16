export type CoverTone = "ink" | "signal" | "paper";

export type CoverIcon =
  | "ShieldCheck" | "WhatsappLogo" | "MagicWand" | "FileText" | "UsersThree" | "Headset"
  | "Lightning" | "Database" | "Microphone" | "Browser" | "LockKey" | "PersonSimple"
  | "House" | "Car" | "Scan" | "CalendarCheck" | "Robot" | "LinkedinLogo" | "Books"
  | "Cube" | "SelectionAll" | "BookOpen" | "Article" | "ForkKnife" | "GameController"
  | "GridNine" | "Ticket";

export interface ProjectCover {
  tone: CoverTone;
  icon: CoverIcon;
  /** Big number with a label, or a short subject when there is no number to show. */
  stat?: { value: string; label: { en: string; nl: string } };
  subject?: string;
  /** Three system steps, left to right. */
  flow: string[];
}

export interface Project {
  id: string;
  slug: string;
  title: string;
  category: "ai/ml" | "professional";
  date: string;
  year: number;
  priority: number;
  description: {
    en: string;
    nl: string;
  };
  technologies: string[];
  siteUrl: string | null;
  image: string;
  featured: boolean;
  /** Editorial cover (components/ui/ProjectCover). Stat numbers come from the description. */
  cover: ProjectCover;
  /** Homepage work-stack content. Only the featured projects carry it. */
  showcase?: {
    client: string;
    summary: { en: string; nl: string };
    metrics: { value: string; label: { en: string; nl: string } }[];
  };
}

export const projects: Project[] = [
  {
    id: "hillclimb",
    slug: "self-improving-support-agent",
    title: "A Support Agent That Tunes Itself",
    category: "ai/ml",
    date: "2026-12",
    year: 2026,
    priority: 0,
    description: {
      en: "Most AI agents are improved by someone reading bad answers and editing the prompt by hand. I wanted to see how far an agent gets when that loop runs on its own. The agent answers customer questions for a fictional coffee subscription shop, Kroeskop Koffie. A grader scores every answer against a reference answer, and a coach reads the failures and rewrites the agent's instructions. An edit is only kept if the score goes up on 50 training questions without dropping on 10 questions the coach never sees, so the agent cannot simply memorise the test. Real run: the starting instructions scored 40 of 50 and 7 of 10 on the unseen questions. After one coach rewrite it scored 50 of 50 and 10 of 10, with no new model and no human edits. Running the same instructions again gave 47 of 50, and the replay shows that too, because one lucky run is not a result. The knowledge base held only facts; five shop habits, like offering a pause before a cancellation, lived only in the reference answers. Finding habits nobody wrote down is the coach's real job.",
      nl: "De meeste AI-agents worden beter doordat iemand foute antwoorden leest en de prompt met de hand aanpast. Ik wilde zien hoe ver een agent komt als die lus vanzelf draait. De agent beantwoordt klantvragen voor een verzonnen koffie-abonnementswinkel, Kroeskop Koffie. Een beoordelaar scoort elk antwoord tegen een referentieantwoord, en een coach leest de fouten en herschrijft de instructies van de agent. Een wijziging blijft alleen staan als de score omhoog gaat op 50 trainingsvragen zonder te dalen op 10 vragen die de coach nooit ziet, zodat de agent de test niet kan uit het hoofd leren. Echte run: de startinstructies scoorden 40 van 50 en 7 van 10 op de onbekende vragen. Na één herschrijving door de coach scoorde hij 50 van 50 en 10 van 10, zonder nieuw model en zonder menselijke aanpassingen. Dezelfde instructies opnieuw draaien gaf 47 van 50, en de replay laat dat ook zien, want één gelukkige run is geen resultaat. De kennisbank bevatte alleen feiten; vijf gewoontes van de winkel, zoals een pauze aanbieden voor een opzegging, stonden alleen in de referentieantwoorden. Gewoontes vinden die niemand opschreef is het echte werk van de coach.",
    },
    technologies: ["AI Agents", "Evals", "LLM-as-judge", "Node.js", "TypeScript"],
    siteUrl: "/sims/hillclimb.html",
    image: "/images/ai_agents.png",
    cover: {
      tone: "paper",
      icon: "Robot",
      stat: {
        value: "40 → 50",
        label: { en: "answers right out of 50, no human edits", nl: "goede antwoorden van 50, zonder menselijke aanpassingen" },
      },
      flow: ["Agent", "Grader", "Coach"],
    },
    featured: false,
  },
  // --- AI/ML Projects ---
  {
    id: "ai-slouch",
    slug: "slouch-ai-posture-coach",
    title: "Slouch - AI Posture Coach",
    category: "ai/ml",
    date: "2026-01",
    year: 2026,
    priority: 10,
    description: {
      en: "I kept catching myself slouching during long coding sessions and realized most posture apps either need expensive hardware or send your webcam feed to some server. Neither felt right, so I built Slouch: a posture coach that runs 100% in the browser using MediaPipe Pose. No backend, no data leaving your device, ever. The app analyzes your posture in real-time through torso metrics like shoulder width, hip alignment, and tilt. I added a smart calibration system so it adapts to your body and chair setup, time-delayed alerts to avoid false triggers from quick movements, and sensitivity presets (Easy/Medium/Hard) so you can ease into it. When you slouch too long, you get a gentle audio nudge. Built with React, TypeScript, and a glassmorphism UI. Currently live at slouch.pro with a waitlist powered by Supabase.",
      nl: "Tijdens lange codeersessies betrapte ik mezelf er steeds op dat ik onderuitgezakt zat. De meeste houdingsapps vereisen duur hardware of sturen je webcamfeed naar een server. Geen van beide leek me acceptabel. Dus bouwde ik Slouch: een houdingscoach die 100% in de browser draait via MediaPipe Pose. Geen backend, geen data die je apparaat verlaat, nooit. De app analyseert je houding real-time via romp-metrieken zoals schouderbreedte, heupuitlijning en kanteling. Ik heb een slim kalibratiesysteem toegevoegd zodat de app zich aanpast aan jouw lichaam en stoelopstelling, vertraagde meldingen om valse triggers bij snelle bewegingen te vermijden, en gevoeligheidsprofielen (Makkelijk/Gemiddeld/Moeilijk). Zit je te lang krom, dan krijg je een subtiel geluidsignaal. Gebouwd met React, TypeScript en een glassmorphism-interface. Live op slouch.pro met een wachtlijst via Supabase.",
    },
    technologies: [
      "MediaPipe",
      "React",
      "TypeScript",
      "Vite",
      "Tailwind CSS",
      "Supabase",
      "Computer Vision",
      "Client-side AI",
    ],
    siteUrl: "https://slouch.pro",
    image: "/images/slouch_glass.png",
    cover: {
      tone: "paper",
      icon: "PersonSimple",
      stat: {
        value: "100%",
        label: {
          en: "in the browser, no server",
          nl: "in de browser, geen server",
        },
      },
      flow: ["Webcam", "MediaPipe", "Nudge"],
    },
    featured: true,
  },
  {
    id: "ai-whatsapp-agent",
    slug: "whatsapp-ai-business-agent",
    title: "WhatsApp AI Business Agent",
    category: "ai/ml",
    date: "2026-01",
    year: 2026,
    priority: 2,
    description: {
      en: "At Vloto, our customer support line was getting flooded with repetitive phone calls. The same questions about pricing, car availability, and booking details over and over. I built an AI agent on the WhatsApp Business API that gives customers a faster channel to get answers, in both Dutch and English, matching Vloto's tone. Beyond answering FAQs from a trained knowledge base, the agent uses tool calling to perform actual actions on bookings (extending rentals, checking availability, updating details), all with backend validation layers to ensure security and data integrity. The result: phone calls dropped significantly, and the agent now autonomously resolves 55% of all WhatsApp conversations without any human involvement. The solving rate keeps climbing as the knowledge base and available tools grow.",
      nl: "Bij Vloto stroomde onze klantenservicelijn vol met dezelfde telefoontjes: steeds weer dezelfde vragen over prijzen, beschikbaarheid en boekingsdetails. Ik bouwde een AI-agent op de WhatsApp Business API die klanten een sneller kanaal geeft voor antwoorden, in zowel Nederlands als Engels, in de toon van Vloto. Naast het beantwoorden van veelgestelde vragen via een getrainde kennisbank, gebruikt de agent tool calling om daadwerkelijk acties uit te voeren op boekingen (verlengingen regelen, beschikbaarheid checken, details bijwerken), allemaal met backend-validatie voor veiligheid en data-integriteit. Het resultaat: het aantal telefoontjes daalde aanzienlijk, en de agent lost nu 55% van alle WhatsApp-gesprekken autonoom op zonder menselijke tussenkomst. Het oplossingspercentage blijft stijgen naarmate de kennisbank en beschikbare tools groeien.",
    },
    technologies: [
      "WhatsApp Business API",
      "OpenAI GPT-4",
      "Node.js",
      "FastAPI",
      "Python",
      "RAG",
      "Calendar API",
      "NLP",
    ],
    siteUrl: null,
    image: "/images/whatsapp_agent.png",
    cover: {
      tone: "signal",
      icon: "WhatsappLogo",
      subject: "Agent",
      flow: ["WhatsApp", "GPT-4 agent", "Booking API"],
    },
    featured: true,
    showcase: {
      client: "Vloto",
      summary: {
        en: "A WhatsApp agent that answers in Dutch and English and changes real bookings through validated tool calls.",
        nl: "Een WhatsApp-agent die in het Nederlands en Engels antwoordt en echte boekingen aanpast via gevalideerde tool calls.",
      },
      metrics: [
        { value: "55%", label: { en: "Conversations resolved without a human", nl: "Gesprekken opgelost zonder mens" } },
        { value: "80K+", label: { en: "Customers on the channel", nl: "Klanten op het kanaal" } },
      ],
    },
  },
  {
    id: "ai-01",
    slug: "ai-image-editor",
    title: "AI Image Editor",
    category: "ai/ml",
    date: "2025-02",
    year: 2025,
    priority: 3,
    description: {
      en: "A full-stack web app integrating Stable Diffusion and ControlNet for image generation. Features a drag-and-drop editor with prompt suggestions, one-click upscaling, and layer-based editing. Built as a side project to explore generative AI capabilities hands-on.",
      nl: "Een full-stack webapplicatie die Stable Diffusion en ControlNet integreert voor beeldgeneratie. Voorzien van een drag-and-drop editor met promptsuggesties, upscaling met één klik en laaggebaseerde bewerking. Gebouwd als zijproject om generatieve AI-mogelijkheden in de praktijk te verkennen.",
    },
    technologies: [
      "Stable Diffusion",
      "Next.js",
      "Vision AI",
      "ControlNet",
      "Python",
    ],
    siteUrl: null,
    image: "/images/ai_creative.png",
    cover: {
      tone: "paper",
      icon: "MagicWand",
      subject: "Diffusion",
      flow: ["Prompt", "Stable Diffusion", "Upscale"],
    },
    featured: false,
  },
  {
    id: "ai-02",
    slug: "enterprise-rag-platform",
    title: "Enterprise RAG & Knowledge Base Platform",
    category: "ai/ml",
    date: "2025-01",
    year: 2025,
    priority: 8,
    description: {
      en: "The company had millions of internal documents spread across 10+ data sources. Employees were wasting hours searching for information that existed somewhere but was impossible to find. I built a RAG platform that indexes all of it with a scalable ingestion pipeline handling 10k+ PDFs, using Qdrant for vector storage and LangChain for retrieval orchestration. The key decision was keeping everything on-premise with Llama 3 to maintain data sovereignty. It delivers context-aware answers in under 1 second with 95% retrieval accuracy. Started as a prototype for one team, now runs organization-wide.",
      nl: "Het bedrijf had miljoenen interne documenten verspreid over 10+ databronnen. Medewerkers verspilden uren aan zoeken naar informatie die ergens bestond maar onvindbaar was. Ik bouwde een RAG-platform dat alles indexeert via een schaalbare ingestie-pipeline die 10k+ PDF's verwerkt, met Qdrant voor vectoropslag en LangChain voor retrieval-orkestratie. De cruciale beslissing was alles on-premise te houden met Llama 3 om datasouvereiniteit te waarborgen. Het levert contextbewuste antwoorden in onder één seconde met 95% retrieval-nauwkeurigheid. Begon als prototype voor één team, draait nu organisatiebreed.",
    },
    technologies: [
      "Llama 3",
      "Qdrant",
      "FastAPI",
      "LangChain",
      "OpenAI",
      "Meilisearch",
      "Unstructured.io",
      "Streamlit",
      "Docker",
      "Python",
    ],
    siteUrl: null,
    image: "/images/ai_server.png",
    cover: {
      tone: "paper",
      icon: "Database",
      stat: {
        value: "95%",
        label: {
          en: "retrieval accuracy",
          nl: "retrieval-nauwkeurigheid",
        },
      },
      flow: ["10k+ PDFs", "Qdrant", "Llama 3"],
    },
    featured: true,
  },
  {
    id: "ai-03",
    slug: "full-stack-multi-agent",
    title: "Full-Stack Multi-Agent",
    category: "ai/ml",
    date: "2024-11",
    year: 2024,
    priority: 4,
    description: {
      en: "I wanted to see how far I could push autonomous AI. Could a crew of agents handle a full project without me touching it? I built a system with 6 specialized agents (research, code, review) orchestrated through CrewAI and LangGraph. Each agent has its own role, tools, and memory. They collaborate, pass context, and self-correct. By parallelizing the workflows, total project execution time dropped by 80%. It's my sandbox for testing what agentic AI can actually do end-to-end.",
      nl: "Ik wilde zien hoe ver ik autonome AI kon pushen: zou een team van agents een volledig project kunnen afhandelen zonder dat ik er iets aan hoef te doen? Ik bouwde een systeem met 6 gespecialiseerde agents (onderzoek, code, review) georkestreerd via CrewAI en LangGraph. Elke agent heeft zijn eigen rol, tools en geheugen. Ze werken samen, geven context door en corrigeren zichzelf. Door de workflows te parallelliseren daalde de totale projectuitvoeringstijd met 80%. Het is mijn sandbox voor het testen van wat agentische AI end-to-end écht kan.",
    },
    technologies: ["CrewAI", "LangGraph", "Claude 3.5", "Python", "Agents"],
    siteUrl: null,
    image: "/images/ai_agents.png",
    cover: {
      tone: "ink",
      icon: "UsersThree",
      stat: {
        value: "80%",
        label: {
          en: "less execution time",
          nl: "kortere doorlooptijd",
        },
      },
      flow: ["Research", "Code", "Review"],
    },
    featured: false,
  },
  {
    id: "ai-04",
    slug: "outlook-agenda-ai",
    title: "Outlook Agenda AI",
    category: "ai/ml",
    date: "2024-09",
    year: 2024,
    priority: 14,
    description: {
      en: "At Vloto, scheduling meetings across teams was a constant time sink. I built an AI assistant that analyzes inbox context via Microsoft Graph and books appointments automatically. It predicts scheduling conflicts, suggests optimal time slots, and sends reminders to all participants. Handles 90% of complex scheduling scenarios correctly, cutting down the admin overhead significantly.",
      nl: "Bij Vloto kostte het plannen van vergaderingen over teams heen constant veel tijd. Ik bouwde een AI-assistent die inbox-context analyseert via Microsoft Graph en automatisch afspraken inboekt. Het voorspelt planningsconflicten, stelt optimale tijdslots voor en stuurt herinneringen naar alle deelnemers. Het systeem handelt 90% van de complexe planningsscenario's correct af, wat de administratieve overhead aanzienlijk vermindert.",
    },
    technologies: ["GPT-4", "Outlook Graph", "Python", "Azure", "NLP"],
    siteUrl: null,
    image: "/images/ai_comm.png",
    cover: {
      tone: "signal",
      icon: "CalendarCheck",
      stat: {
        value: "90%",
        label: {
          en: "of complex scheduling handled",
          nl: "van complexe planning afgehandeld",
        },
      },
      flow: ["Inbox", "GPT-4", "Calendar"],
    },
    featured: false,
  },
  {
    id: "ai-05",
    slug: "linkedin-ai-outreach",
    title: "LinkedIn AI Outreach",
    category: "ai/ml",
    date: "2024-07",
    year: 2024,
    priority: 16,
    description: {
      en: "Growing a professional network manually on LinkedIn is painfully slow. I built a bot that identifies relevant leads based on profile analysis, drafts personalized outreach messages, and manages connection requests within safe rate limits. It establishes 150+ meaningful connections per run with high relevance scores. Uses Puppeteer for browser automation and Gemini Pro for intelligent message generation.",
      nl: "Handmatig een professioneel netwerk opbouwen op LinkedIn is pijnlijk traag. Ik bouwde een bot die relevante leads identificeert op basis van profielanalyse, gepersonaliseerde outreach-berichten opstelt en verbindingsverzoeken beheert binnen veilige limieten. Het legt 150+ betekenisvolle connecties per run met hoge relevantiescore. Gebruikt Puppeteer voor browserautomatisering en Gemini Pro voor intelligente berichtgeneratie.",
    },
    technologies: [
      "Puppeteer",
      "Gemini Pro",
      "SerpAPI",
      "Node.js",
      "Automation",
    ],
    siteUrl: null,
    image: "/images/ai_linkedin.png",
    cover: {
      tone: "ink",
      icon: "LinkedinLogo",
      stat: {
        value: "150+",
        label: {
          en: "relevant connections per run",
          nl: "relevante connecties per run",
        },
      },
      flow: ["SerpAPI", "Gemini", "Puppeteer"],
    },
    featured: false,
  },
  {
    id: "ai-06",
    slug: "ai-meeting-assistant-voice-automation",
    title: "AI Meeting Assistant & Voice Automation",
    category: "ai/ml",
    date: "2024-05",
    year: 2024,
    priority: 8,
    description: {
      en: "Manual note-taking in meetings was eating up hours every week, and important action items kept falling through the cracks. I built a meeting intelligence platform that captures live audio via WebRTC, transcribes in real-time, summarizes key points, and automatically assigns action items with calendar integration. For sensitive environments, there's a fully offline mode using Whisper.cpp and local LLMs, so no data leaves the room. Even in noisy conditions it hits 85% accuracy. Teams using it save an average of 5 hours per week on meeting admin.",
      nl: "Handmatig notities maken in vergaderingen kostte wekelijks uren, en belangrijke actiepunten bleven door de mazen vallen. Ik bouwde een meeting intelligence platform dat live audio opneemt via WebRTC, real-time transcribeert, kernpunten samenvat en actiepunten automatisch toewijst met agenda-integratie. Voor gevoelige omgevingen is er een volledig offline modus via Whisper.cpp en lokale LLMs, dus geen data verlaat de ruimte. Zelfs in lawaaierige omstandigheden haalt het 85% nauwkeurigheid. Teams die het gebruiken besparen gemiddeld 5 uur per week aan vergaderadministratie.",
    },
    technologies: [
      "Whisper",
      "Whisper.cpp",
      "GPT-4",
      "Local LLM",
      "WebRTC",
      "React",
      "Python",
      "C++",
    ],
    siteUrl: null,
    image: "/images/ai_notulist.png",
    cover: {
      tone: "ink",
      icon: "Microphone",
      stat: {
        value: "5 h",
        label: {
          en: "saved per team, every week",
          nl: "bespaard per team, elke week",
        },
      },
      flow: ["WebRTC", "Whisper", "Action items"],
    },
    featured: false,
  },
  {
    id: "ai-07",
    slug: "ai-website-builder",
    title: "AI Website Builder",
    category: "ai/ml",
    date: "2024-03",
    year: 2024,
    priority: 9,
    description: {
      en: "Clients at Virelio would describe what they wanted for their website in a few sentences. I wanted to turn that into a working site without the usual back-and-forth. I built a pipeline that takes a simple customer brief, generates copy with GPT-4, creates images with DALL·E 3, and deploys a full Next.js site in under 10 minutes. It handles design tokens, layout generation, and asset creation automatically. 5+ client sites have been built and deployed through this pipeline so far.",
      nl: "Klanten bij Virelio beschreven in een paar zinnen wat ze voor hun website wilden. Ik wilde dat omzetten naar een werkende site zonder het gebruikelijke heen-en-weer. Ik bouwde een pipeline die een eenvoudige klantbrief aanneemt, tekst genereert met GPT-4, afbeeldingen maakt met DALL·E 3 en een complete Next.js site deployt in minder dan 10 minuten. Het regelt design tokens, layoutgeneratie en asset-aanmaak automatisch. Tot nu toe zijn er 5+ klantsites via deze pipeline gebouwd en live gezet.",
    },
    technologies: ["GPT-4", "Vercel AI SDK", "DALL·E 3", "Next.js", "React"],
    siteUrl: null,
    image: "/images/ai_website.png",
    cover: {
      tone: "ink",
      icon: "Browser",
      stat: {
        value: "<10 min",
        label: {
          en: "from brief to live site",
          nl: "van briefing tot live site",
        },
      },
      flow: ["Brief", "GPT-4", "Next.js"],
    },
    featured: false,
  },
  {
    id: "ai-08",
    slug: "personal-full-stack-agent",
    title: "Personal Full-Stack Agent",
    category: "ai/ml",
    date: "2024-01",
    year: 2024,
    priority: 15,
    description: {
      en: "I built myself a 24/7 operations agent that manages my email, calendar, and research tasks autonomously. It uses persistent memory so it knows my preferences and context, and custom tool APIs to actually take actions, not just suggest them. It handles daily logistics and information retrieval without me having to think about it. Documented result: +30% increase in daily efficiency. It's the tool I use most and nobody else sees.",
      nl: "Ik bouwde mezelf een 24/7 operaties-agent die mijn e-mail, agenda en onderzoekstaken autonoom beheert. Het gebruikt persistent geheugen zodat het mijn voorkeuren en context kent, en aangepaste tool-API's om daadwerkelijk acties uit te voeren, niet alleen maar suggesties te doen. Het regelt dagelijkse logistiek en informatieophaling zonder dat ik er bij na hoef te denken. Gedocumenteerd resultaat: +30% toename in dagelijkse efficiëntie. Het is de tool die ik het meest gebruik en die niemand anders ziet.",
    },
    technologies: ["AutoGPT", "Memory Layers", "Tools API", "Python", "Docker"],
    siteUrl: null,
    image: "/images/ai_personal.png",
    cover: {
      tone: "paper",
      icon: "Robot",
      stat: {
        value: "+30%",
        label: {
          en: "daily efficiency",
          nl: "dagelijkse efficiëntie",
        },
      },
      flow: ["Email", "Memory", "Tools"],
    },
    featured: false,
  },
  {
    id: "ai-10",
    slug: "claude-workflow-automator",
    title: "Claude Workflow Automator",
    category: "ai/ml",
    date: "2024-10",
    year: 2024,
    priority: 7,
    description: {
      en: "I started using Claude heavily for my own work and realized the real power wasn't in one-off prompts but in structured, repeatable workflows. I built 30+ advanced prompt engineering pipelines using the Anthropic API, Artifacts, and MCP Servers: everything from generating complex documents to automated code review to client report generation. These are now integrated into 20+ core business processes at Vloto and Virelio. It's the backbone of how I scale my output across multiple projects simultaneously.",
      nl: "Ik begon Claude intensief te gebruiken voor mijn eigen werk en merkte dat de echte kracht niet in losse prompts zat, maar in gestructureerde, herhaalbare workflows. Ik bouwde 30+ geavanceerde prompt engineering pipelines via de Anthropic API, Artifacts en MCP Servers: van het genereren van complexe documenten tot geautomatiseerde code-review en klantrapportages. Deze zijn nu geïntegreerd in 20+ kernbedrijfsprocessen bij Vloto en Virelio. Het is de ruggengraat van hoe ik mijn output opschaal over meerdere projecten tegelijk.",
    },
    technologies: [
      "Anthropic API",
      "Artifacts",
      "MCP Servers",
      "Python",
      "Automation",
    ],
    siteUrl: null,
    image: "/images/ai_claude.png",
    cover: {
      tone: "signal",
      icon: "Lightning",
      stat: {
        value: "30+",
        label: {
          en: "Claude pipelines in daily use",
          nl: "Claude-pipelines in dagelijks gebruik",
        },
      },
      flow: ["Anthropic API", "MCP", "Workflows"],
    },
    featured: false,
  },
  {
    id: "ai-13",
    slug: "autonomous-research-agent",
    title: "Autonomous Research Agent",
    category: "ai/ml",
    date: "2023-09",
    year: 2023,
    priority: 17,
    description: {
      en: "I needed a way to go from a topic to a comprehensive report without spending hours on manual research. Built an agent that takes a simple topic input, performs autonomous web searches, reads academic papers, and synthesizes findings into a structured 10-page report with full citations. Exports to Markdown and PDF. It's become my go-to tool for market research, competitive analysis, and technical deep-dives.",
      nl: "Ik had een manier nodig om van een onderwerp naar een uitgebreid rapport te gaan zonder uren aan handmatig onderzoek te besteden. Ik bouwde een agent die een eenvoudige onderwerpinput aanneemt, autonome webzoekopdrachten uitvoert, academische papers leest en bevindingen synthetiseert tot een gestructureerd rapport van 10 pagina's met volledige bronvermeldingen. Exporteert naar Markdown en PDF. Het is mijn vaste tool geworden voor marktonderzoek, concurrentieanalyse en technische diepgangen.",
    },
    technologies: [
      "Perplexity-style",
      "Browserless",
      "Markdown Export",
      "Python",
      "LangChain",
    ],
    siteUrl: null,
    image: "/images/ai_research.png",
    cover: {
      tone: "ink",
      icon: "Books",
      stat: {
        value: "10",
        label: {
          en: "page cited report from one topic",
          nl: "pagina's rapport met bronnen, uit één onderwerp",
        },
      },
      flow: ["Topic", "Web search", "Report"],
    },
    featured: false,
  },
  {
    id: "ai-15",
    slug: "enterprise-ai-platform",
    title: "Enterprise AI Platform",
    category: "ai/ml",
    date: "2023-04",
    year: 2023,
    priority: 9,
    description: {
      en: "The company needed AI capabilities but couldn't send data to external providers. Strict compliance requirements meant everything had to stay on-premise. I designed a fully private LLM platform running local 70B Llama models via Ollama, with Qdrant for vector storage and a multi-agent architecture that routes queries to specialized agents. The key challenge was getting acceptable inference speeds on standard enterprise hardware. After optimizing the pipeline, we hit <2s response times. The platform now serves around 400 employees across the organization with zero data leaving the premises.",
      nl: "Het bedrijf had AI-capaciteiten nodig maar mocht geen data naar externe providers sturen. Strikte compliance-eisen betekenden dat alles on-premise moest blijven. Ik ontwierp een volledig privaat LLM-platform dat lokale 70B Llama-modellen draait via Ollama, met Qdrant voor vectoropslag en een multi-agent architectuur die queries doorstuurt naar gespecialiseerde agents. De grootste uitdaging was acceptabele inferentiesnelheden halen op standaard bedrijfshardware. Na optimalisatie van de pipeline kwamen we op minder dan 2 seconden responstijd. Het platform bedient nu zo'n 400 medewerkers in de organisatie zonder dat er ook maar één byte het pand verlaat.",
    },
    technologies: [
      "Llama 3 70B",
      "Ollama",
      "On-premise AI",
      "Multi-agent",
      "RAG",
      "Qdrant",
      "Python",
      "Docker",
      "Enterprise Security",
    ],
    siteUrl: null,
    image: "/images/ai_defgpt.png",
    cover: {
      tone: "signal",
      icon: "LockKey",
      stat: {
        value: "~400",
        label: {
          en: "employees, no data leaves the building",
          nl: "medewerkers, geen data naar buiten",
        },
      },
      flow: ["Ollama", "Llama 3 70B", "Qdrant"],
    },
    featured: true,
  },

  // --- Professional Projects ---
  {
    id: "01",
    slug: "vloto-bv",
    title: "Vloto B.V.",
    category: "professional",
    date: "2023-02",
    year: 2023,
    priority: 11,
    description: {
      en: "At Vloto, I'm responsible for the backend infrastructure of a luxury car-sharing service. I've built and maintained the admin dashboard, implemented complex features like family sharing and coupon integration, developed RESTful APIs, and introduced AI-powered automations including the WhatsApp agent and fraud prevention system. My work spans from day-to-day Laravel API development to building AI initiatives that directly impact the bottom line.",
      nl: "Bij Vloto ben ik verantwoordelijk voor de backend-infrastructuur van een premium autodeel-service. Ik heb het admin dashboard gebouwd en onderhouden, complexe features geïmplementeerd zoals familiedeling en kortingsbonintegratie, RESTful API's ontwikkeld en AI-automatiseringen geïntroduceerd waaronder de WhatsApp-agent en het fraudepreventiesysteem. Mijn werk loopt uiteen van dagelijkse Laravel API-ontwikkeling tot het bouwen van AI-initiatieven die rechtstreeks bijdragen aan het bedrijfsresultaat.",
    },
    technologies: [
      "PHP",
      "Laravel",
      "API's",
      "MySql",
      "AI",
      "HTML/CSS",
      "Composer",
      "Imagick",
      "RapidAPI",
    ],
    siteUrl: "https://vloto.nl/",
    image: "/images/portfolio-10.png",
    cover: {
      tone: "ink",
      icon: "Car",
      subject: "Car sharing",
      flow: ["Admin", "Laravel APIs", "AI"],
    },
    featured: false,
  },
  {
    id: "qa-agents",
    slug: "ai-qa-agents",
    title: "AI QA Agents for a Car-Sharing App",
    category: "professional",
    date: "2026-10",
    year: 2026,
    priority: 0,
    description: {
      en: "At Vloto we are just four developers, shipping a mobile app, a dashboard and an API at high speed on top of several payment systems and detailed charge rules. Testing was always our bottleneck: manual testing covered the obvious screens, but not the edge cases where money or customer trust is at stake. So I took it upon myself to build an AI-driven QA system. Scripted end-to-end tests run first, including exact-euro money checks. Then AI agents with different personas use the app on their own iOS simulators the way real customers do: a careful customer, one who doesn't pay, one who tries to game the system, a brand-new signup, a family sharing an account, and cheaper sweeper agents that each cover one area. Every result is checked against the backend and the business rules. A separate verifier agent re-checks every claimed pass and every finding independently, and only confirmed results count. The team rules each finding with one click in a QA dashboard I built, and those rulings become memory the agents read on the next run, so settled items are never reported twice. A test build reports every screen and API call the agents reach, measured against a catalog of 74 customer journeys on the newest build. The agents only touch staging, test-mode payments and test accounts. In the first two weeks: 52 runs, about 1,270 logged steps, 301 findings flagged and filtered down to 90 confirmed real bugs, 55 of them already fixed, and 64 of 74 journeys verified, at about $6 per agent run. After a live demo the team decided to invest in dedicated hardware to run it full time.",
      nl: "Bij Vloto zijn we maar met vier developers, en we bouwen op hoog tempo een mobiele app, een dashboard en een API bovenop meerdere betaalsystemen en gedetailleerde tariefregels. Testen was altijd onze bottleneck: handmatig testen dekte de bekende schermen, maar niet de randgevallen waar geld of klantvertrouwen op het spel staat. Dus nam ik het op me om een AI-gedreven QA-systeem te bouwen. Eerst draaien gescripte end-to-end tests, inclusief controles tot op de euro. Daarna gebruiken AI-agents met verschillende persona's de app op hun eigen iOS-simulator zoals echte klanten: een zorgvuldige klant, een klant die niet betaalt, een klant die het systeem probeert te bespelen, een nieuwe aanmelder, een gezin dat één account deelt, en goedkopere sweeper-agents die elk één deel van de app afdekken. Elk resultaat wordt gecontroleerd tegen de backend en de bedrijfsregels. Een aparte verifier-agent controleert elke geclaimde pass en elke bevinding onafhankelijk, en alleen bevestigde resultaten tellen. Het team beoordeelt elke bevinding met één klik in een QA-dashboard dat ik bouwde, en die oordelen worden geheugen dat de agents bij de volgende run lezen, zodat afgehandelde punten nooit twee keer terugkomen. Een testbuild meldt elk scherm en elke API-call die de agents bereiken, gemeten tegen een catalogus van 74 klantreizen op de nieuwste build. De agents raken alleen staging, testbetalingen en testaccounts. In de eerste twee weken: 52 runs, zo'n 1.270 gelogde stappen, 301 bevindingen teruggebracht tot 90 bevestigde echte bugs, waarvan 55 al opgelost, en 64 van de 74 klantreizen geverifieerd, voor ongeveer $6 per agent-run. Na een live demo besloot het team te investeren in eigen hardware om het fulltime te draaien.",
    },
    technologies: [
      "AI Agents",
      "iOS Simulator",
      "React Native",
      "Laravel",
      "MySQL",
      "Node.js",
      "TypeScript",
      "GitHub Actions",
    ],
    siteUrl: null,
    image: "/images/qa-agents.png",
    cover: {
      tone: "paper",
      icon: "Scan",
      stat: {
        value: "90",
        label: { en: "real bugs confirmed in two weeks", nl: "echte bugs bevestigd in twee weken" },
      },
      flow: ["Agents", "Verifier", "Rulings"],
    },
    featured: true,
    showcase: {
      client: "Vloto",
      summary: {
        en: "AI agents use the app on iOS simulators like real customers, a separate verifier re-checks every finding, and the team's rulings become the agents' memory.",
        nl: "AI-agents gebruiken de app op iOS-simulators zoals echte klanten, een aparte verifier controleert elke bevinding opnieuw, en de oordelen van het team worden het geheugen van de agents.",
      },
      metrics: [
        { value: "90", label: { en: "Real bugs confirmed in two weeks", nl: "Echte bugs bevestigd in twee weken" } },
        { value: "55", label: { en: "Already fixed", nl: "Al opgelost" } },
        { value: "64/74", label: { en: "Customer journeys verified", nl: "Klantreizen geverifieerd" } },
      ],
    },
  },
  {
    id: "17",
    slug: "invoice-fraud-prevention-platform",
    title: "Invoice Fraud Prevention Platform",
    category: "professional",
    date: "2024-08",
    year: 2024,
    priority: 1,
    description: {
      en: "At Vloto, payment defaults were a serious problem. I built a fraud prevention system that uses behavioral pattern recognition to identify high-risk customers before invoicing. It implements dynamic risk profiles based on transaction history and payment behavior, and pioneered a micro-invoicing approach that splits monthly invoices into smaller periodic payments based on risk scores. The results: 73% reduction in payment defaults, 45% improvement in cash flow, and €2M+ recovered in outstanding payments across 50k+ monthly transactions.",
      nl: "Bij Vloto waren betalingsachterstanden een serieus probleem. Ik bouwde een fraudepreventiesysteem dat gedragspatroonherkenning gebruikt om hoog-risico klanten te identificeren vóór facturering. Het implementeert dynamische risicoprofielen op basis van transactiegeschiedenis en betalingsgedrag, en introduceerde een micro-factureringaanpak die maandelijkse facturen opsplitst in kleinere periodieke betalingen op basis van risicoscores. De resultaten: 73% minder betalingsverzuim, 45% verbetering in cashflow en €2M+ teruggehaald aan openstaande betalingen over 50k+ maandelijkse transacties.",
    },
    technologies: [
      "Laravel",
      "PHP",
      "REST APIs",
      "MySQL",
      "Payment APIs",
      "Mollie",
      "Risk Analytics",
      "Backend Development",
      "API Integration",
    ],
    siteUrl: null,
    image: "/images/fraud-prevention.jpeg",
    cover: {
      tone: "ink",
      icon: "ShieldCheck",
      subject: "Risk scoring",
      flow: ["Transactions", "Risk score", "Micro-invoices"],
    },
    featured: true,
    showcase: {
      client: "Vloto",
      summary: {
        en: "Behavioral risk scoring that flags high-risk customers before they are invoiced, plus micro-invoicing sized to each risk score.",
        nl: "Gedragsgebaseerde risicoscores die risicoklanten markeren vóór de facturatie, plus micro-facturatie afgestemd op elke score.",
      },
      metrics: [
        { value: "73%", label: { en: "Fewer payment defaults", nl: "Minder wanbetalingen" } },
        { value: "€2M+", label: { en: "Outstanding payments recovered", nl: "Openstaande betalingen teruggehaald" } },
        { value: "45%", label: { en: "Better cash flow", nl: "Betere cashflow" } },
      ],
    },
  },
  {
    id: "02",
    slug: "license-plate-detection-system",
    title: "License Plate Detection System",
    category: "ai/ml",
    date: "2023-08",
    year: 2023,
    priority: 13,
    description: {
      en: "A Spanish parking company needed to automate their vehicle access control. I built a computer vision system using C++ and OpenCV that reads license plates from real-time video feeds at 30 FPS. It handles various lighting conditions and weather, achieving 97.3% accuracy across European plate formats. Integrated with their existing parking management software, reducing manual oversight by 85% and eliminating unauthorized access.",
      nl: "Een Spaans parkeerbedrijf moest hun voertuigtoegang automatiseren. Ik bouwde een computer vision-systeem met C++ en OpenCV dat kentekenplaten leest uit real-time videofeeds op 30 FPS. Het verwerkt uiteenlopende licht- en weersomstandigheden en bereikt 97,3% nauwkeurigheid over Europese kentekenformaten. Geïntegreerd met hun bestaande parkeerbeheer-software, wat handmatig toezicht met 85% verminderde en ongeoorloofde toegang elimineerde.",
    },
    technologies: [
      "C++",
      "OpenCV",
      "Visual Studio",
      "Computer Vision",
      "OCR",
      "Machine Learning",
      "Real-time Processing",
      "SQL Database",
      "Windows API",
    ],
    siteUrl: null,
    image: "/images/licenese-plate.jpeg",
    cover: {
      tone: "signal",
      icon: "Scan",
      stat: {
        value: "97.3%",
        label: {
          en: "plate accuracy at 30 FPS",
          nl: "nauwkeurigheid op 30 FPS",
        },
      },
      flow: ["Camera", "OpenCV", "OCR"],
    },
    featured: false,
  },
  {
    id: "03",
    slug: "house-scraper-platform",
    title: "House Scraper Platform",
    category: "professional",
    date: "2024-11",
    year: 2024,
    priority: 10,
    description: {
      en: "The Dutch rental market is brutal. Good apartments disappear within hours. Instead of refreshing Funda all day, I built a Node.js scraper that monitors Funda, MVGM, VBO Verhuurders, and other major platforms every 10 minutes. It filters listings against my criteria and sends instant email notifications. I found my apartment in Amsterdam in 2 months, against an average of 8-12 months. The platform runs 24/7 on my Raspberry Pi with anti-detection measures for continuous operation.",
      nl: "De Nederlandse huurmarkt is meedogenloos: goede appartementen zijn binnen uren weg. In plaats van de hele dag Funda te verversen, bouwde ik een Node.js-scraper die Funda, MVGM, VBO Verhuurders en andere grote platforms elke 10 minuten monitort. Het filtert aanbiedingen op mijn criteria en stuurt directe e-mailmeldingen. Ik vond mijn appartement in Amsterdam in 2 maanden, tegen een gemiddelde van 8 tot 12 maanden. Het platform draait 24/7 op mijn Raspberry Pi met anti-detectiemaatregelen voor continue werking.",
    },
    technologies: [
      "Node.js",
      "Express",
      "PostgreSQL",
      "Axios",
      "Nodemailer",
      "Render",
      "Web Scraping",
      "Real-time Processing",
      "Anti-detection",
    ],
    siteUrl: null,
    image: "/images/portfolio-14.jpeg",
    cover: {
      tone: "paper",
      icon: "House",
      stat: {
        value: "2 mo",
        label: {
          en: "to an apartment, against 8-12",
          nl: "tot een woning, tegen 8-12",
        },
      },
      flow: ["Funda", "Scraper", "Email"],
    },
    featured: false,
  },
  {
    id: "04",
    slug: "image-segmentation-model",
    title: "Image Segmentation Model",
    category: "ai/ml",
    date: "2023-04",
    year: 2023,
    priority: 19,
    description: {
      en: "Built a deep learning model for image segmentation using TensorFlow and Keras. Covered the full pipeline: dataset preparation, model architecture design, training, and evaluation. A hands-on project that deepened my understanding of computer vision fundamentals.",
      nl: "Een deep learning-model gebouwd voor beeldsegmentatie met TensorFlow en Keras. De volledige pipeline doorlopen: datasetvoorbereiding, modelarchitectuurontwerp, training en evaluatie. Een hands-on project dat mijn begrip van de fundamenten van computer vision heeft verdiept.",
    },
    technologies: [
      "Python",
      "TensorFlow",
      "Keras",
      "OpenCV",
      "Pandas",
      "NumPy",
      "Matplotlib",
    ],
    siteUrl: null,
    image: "/images/portfolio-12.png",
    cover: {
      tone: "paper",
      icon: "SelectionAll",
      subject: "Segment",
      flow: ["Dataset", "Keras", "Masks"],
    },
    featured: false,
  },
  {
    id: "15",
    slug: "medical-technical-file-builder",
    title: "Medical Technical File Builder",
    category: "ai/ml",
    date: "2025-01",
    year: 2025,
    priority: 3,
    description: {
      en: "Medical device companies spend months compiling technical dossiers for regulatory approval: FDA, CE marking, ISO standards. A client asked if AI could speed this up. I built a platform using NLP models trained on medical regulations that automatically extracts documentation requirements, generates compliance templates, and cross-references regulatory changes. What used to take 3 months now takes about a week. The system handles the tedious research and formatting while the compliance team focuses on review and sign-off. 5x faster than the traditional process.",
      nl: "Fabrikanten van medische hulpmiddelen besteden maanden aan het samenstellen van technische dossiers voor regelgevingsgoedkeuring: FDA, CE-markering, ISO-normen. Een klant vroeg of AI dit kon versnellen. Ik bouwde een platform met NLP-modellen getraind op medische regelgeving dat automatisch documentatievereisten extraheert, compliance-sjablonen genereert en regelgevingswijzigingen kruisverwijst. Wat vroeger 3 maanden kostte, duurt nu ongeveer een week. Het systeem neemt het saaie onderzoek en de opmaak voor zijn rekening terwijl het compliance-team zich richt op review en aftekening. 5x sneller dan het traditionele proces.",
    },
    technologies: [
      "Python",
      "TensorFlow",
      "Natural Language Processing",
      "FastAPI",
      "PostgreSQL",
      "Docker",
      "AWS",
      "Regulatory AI",
      "Document Processing",
      "Compliance Automation",
    ],
    siteUrl: null,
    image: "/images/portfolio-15.jpeg",
    cover: {
      tone: "paper",
      icon: "FileText",
      subject: "Regulatory AI",
      flow: ["Regulations", "NLP", "Tech file"],
    },
    featured: true,
    showcase: {
      client: "Virelio client",
      summary: {
        en: "NLP trained on medical regulation that drafts the technical files behind FDA, CE and ISO approval.",
        nl: "NLP getraind op medische regelgeving die de technische dossiers opstelt voor FDA-, CE- en ISO-goedkeuring.",
      },
      metrics: [
        { value: "1 week", label: { en: "Per dossier, down from 3 months", nl: "Per dossier, was 3 maanden" } },
      ],
    },
  },
  {
    id: "16",
    slug: "ai-customer-support",
    title: "AI Customer Support",
    category: "ai/ml",
    date: "2025-07",
    year: 2025,
    priority: 4,
    description: {
      en: "For Virelio's own website, I needed a support system that could handle client inquiries without me being online 24/7. I built an AI assistant using OpenAI for conversation processing, ElevenLabs for natural voice synthesis, and n8n for workflow automation. It handles incoming meeting requests, answers questions about our services, and provides instant responses at any hour. It's essentially my digital front desk: professional, always available, and it lets me focus on actual project work instead of answering the same intro questions repeatedly.",
      nl: "Voor de eigen website van Virelio had ik een supportsysteem nodig dat klantvragen kon afhandelen zonder dat ik 24/7 online hoef te zijn. Ik bouwde een AI-assistent met OpenAI voor gespreksverwerking, ElevenLabs voor natuurlijke spraaksynthese en n8n voor workflow-automatisering. Het handelt inkomende vergaderverzoeken af, beantwoordt vragen over onze diensten en geeft directe antwoorden op elk uur van de dag. Het is in wezen mijn digitale receptie: professioneel, altijd beschikbaar, en het stelt me in staat om te focussen op echt projectwerk in plaats van steeds dezelfde introducerende vragen te beantwoorden.",
    },
    technologies: [
      "OpenAI API",
      "ElevenLabs",
      "n8n Automation",
      "Natural Language Processing",
      "Speech Synthesis",
      "Workflow Automation",
      "Python",
      "API Integration",
      "Voice AI",
      "Customer Support AI",
    ],
    siteUrl: "https://virelio.nl",
    image: "/images/ai-customer-support.jpeg",
    cover: {
      tone: "signal",
      icon: "Headset",
      subject: "Voice + chat",
      flow: ["Caller", "OpenAI", "n8n"],
    },
    featured: true,
    showcase: {
      client: "Virelio",
      summary: {
        en: "A voice and chat front desk that answers questions about the services and books meetings on its own.",
        nl: "Een voice- en chatreceptie die vragen over de diensten beantwoordt en zelf afspraken inplant.",
      },
      metrics: [
        { value: "24/7", label: { en: "Answering, even when I am offline", nl: "Bereikbaar, ook als ik offline ben" } },
      ],
    },
  },
  {
    id: "06",
    slug: "sliced-marketplace",
    title: "Sliced Marketplace",
    category: "professional",
    date: "2022-01",
    year: 2022,
    priority: 18,
    description: {
      en: "Co-founded Bitsliced, an NFT marketplace for real-world asset digitization. Managed the platform's development, overseeing a team of four, handling deadlines, QA, hiring, and tech research alongside the actual coding in React, Node.js, and MongoDB.",
      nl: "Medeoprichter van Bitsliced, een NFT-marktplaats voor de digitalisering van fysieke activa. Leidde de platformontwikkeling en stuurde een team van vier aan, verantwoordelijk voor deadlines, kwaliteitscontrole, werving en technologisch onderzoek, naast het zelf coderen in React, Node.js en MongoDB.",
    },
    technologies: [
      "React",
      "Tailwind css",
      "Node.js",
      "MongoDB",
      "TypeScript",
      "HTML/CSS",
    ],
    siteUrl: null,
    image: "/images/portfolio-08.jpg",
    cover: {
      tone: "signal",
      icon: "Cube",
      subject: "NFT",
      flow: ["React", "Node.js", "MongoDB"],
    },
    featured: false,
  },
  {
    id: "09",
    slug: "yamba",
    title: "Yamba",
    category: "professional",
    date: "2019-09",
    year: 2019,
    priority: 25,
    description: {
      en: "Built an event management platform for Yamba Festival Company: ticketing with payment processing, automated email notifications, and a merchandise store. Included an admin dashboard for real-time sales monitoring and analytics.",
      nl: "Een evenementenbeheerplatform gebouwd voor Yamba Festival Company: ticketverkoop met betalingsverwerking, geautomatiseerde e-mailmeldingen en een merchandise-winkel. Inclusief een admin dashboard voor real-time verkoopmonitoring en analyses.",
    },
    technologies: ["Wordpress", "eCommerce plugin", "PHP", "VPS Hosting"],
    siteUrl: null,
    image: "/images/yamba.jpeg",
    cover: {
      tone: "ink",
      icon: "Ticket",
      subject: "Festival",
      flow: ["Tickets", "Payments", "Merch"],
    },
    featured: false,
  },
  {
    id: "10",
    slug: "tic-tac-toe",
    title: "Tic Tac Toe",
    category: "professional",
    date: "2020-01",
    year: 2020,
    priority: 24,
    description: {
      en: "A web-based Tic Tac Toe game built with vanilla JavaScript. Focused on clean code architecture, game logic implementation, and responsive design. Early career project that taught me state management fundamentals.",
      nl: "Een webgebaseerd Tic Tac Toe-spel gebouwd met vanilla JavaScript. Gericht op een schone code-architectuur, implementatie van spellogica en responsief design. Een vroeg carrièreproject dat me de fundamenten van state management leerde.",
    },
    technologies: ["Javascript", "HTML/CSS"],
    siteUrl: null,
    image: "/images/portfolio-04.jpg",
    cover: {
      tone: "paper",
      icon: "GridNine",
      subject: "3×3",
      flow: ["JavaScript", "State", "DOM"],
    },
    featured: false,
  },
  {
    id: "11",
    slug: "snake-3d",
    title: "Snake 3D",
    category: "professional",
    date: "2020-04",
    year: 2020,
    priority: 23,
    description: {
      en: "A 3D Snake game built in Unity with C#. Features include power-up mechanics, dynamic obstacle generation, and custom physics. A fun project that pushed me into game development territory.",
      nl: "Een 3D Snake-spel gebouwd in Unity met C#. Functies zijn onder meer power-up-mechanismen, dynamische obstakelgeneratie en aangepaste fysica. Een leuk project dat me het game development-terrein op duwde.",
    },
    technologies: ["Unity", "C#", "Javascript"],
    siteUrl: null,
    image: "/images/portfolio-05.jpg",
    cover: {
      tone: "signal",
      icon: "GameController",
      subject: "3D",
      flow: ["Unity", "C#", "Physics"],
    },
    featured: false,
  },
  {
    id: "12",
    slug: "restaurant-management-system",
    title: "Restaurant",
    category: "professional",
    date: "2020-07",
    year: 2020,
    priority: 22,
    description: {
      en: "Built 'Excellent Taste', a multi-user restaurant management system with reservation handling, online ordering, and role-based interfaces for customers, waitstaff, and kitchen staff. Implemented security with role-based permissions and PDF receipt generation in PHP and MySQL.",
      nl: "Gebouwd 'Excellent Taste', een multi-user restaurantbeheersysteem met reserveringsbeheer, online bestellingen en rolgebaseerde interfaces voor klanten, bediening en keukenmedewerkers. Beveiliging geïmplementeerd met rolgebaseerde permissies en PDF-bonnen-generatie in PHP en MySQL.",
    },
    technologies: [
      "PHP",
      "HTML/CSS",
      "Javascript",
      "MySQL",
      "jQuery",
    ],
    siteUrl: null,
    image: "/images/restaurant.jpeg",
    cover: {
      tone: "signal",
      icon: "ForkKnife",
      stat: {
        value: "3",
        label: {
          en: "roles: guests, staff, kitchen",
          nl: "rollen: gasten, bediening, keuken",
        },
      },
      flow: ["Reserve", "Order", "Kitchen"],
    },
    featured: false,
  },
  {
    id: "13",
    slug: "myaddbooker",
    title: "MyAddBooker",
    category: "professional",
    date: "2021-03",
    year: 2021,
    priority: 20,
    description: {
      en: "Worked on the frontend of MyAddBooker using React, GraphQL, and Ant Design. Built interactive features and data-driven components, gaining experience with GraphQL APIs and component-based architecture.",
      nl: "Aan de frontend van MyAddBooker gewerkt met React, GraphQL en Ant Design. Interactieve functies en datagestuurd componenten gebouwd, en ervaring opgedaan met GraphQL API's en component-gebaseerde architectuur.",
    },
    technologies: [
      "ReactJS",
      "Ant Design",
      "Node.js",
      "cmder",
      "graphQL",
    ],
    siteUrl: null,
    image: "/images/portfolio-07.jpg",
    cover: {
      tone: "paper",
      icon: "BookOpen",
      subject: "GraphQL",
      flow: ["React", "GraphQL", "Ant Design"],
    },
    featured: false,
  },
  {
    id: "14",
    slug: "blog-website",
    title: "Blog Website",
    category: "professional",
    date: "2022-08",
    year: 2022,
    priority: 21,
    description: {
      en: "A full-featured blog platform built with Laravel: user registration, profile management, post CRUD with the Blade template engine, follow system between creators, automated emails, and API endpoints. Deployed with Docker.",
      nl: "Een volwaardig blogplatform gebouwd met Laravel: gebruikersregistratie, profielbeheer, post CRUD via de Blade-templateengine, een volgsysteem tussen makers, geautomatiseerde e-mails en API-endpoints. Gedeployd met Docker.",
    },
    technologies: [
      "PHP",
      "Bootstrap",
      "Node.js",
      "MySql",
      "Javascript",
      "HTML/CSS",
      "Composer",
    ],
    siteUrl: null,
    image: "/images/blog-site.jpeg",
    cover: {
      tone: "ink",
      icon: "Article",
      subject: "Blog",
      flow: ["Laravel", "Blade", "Docker"],
    },
    featured: false,
  },
];

// Slug-based IDs for the featured projects shown on the homepage
const FEATURED_SLUGS = new Set([
  "ai-qa-agents",
  "invoice-fraud-prevention-platform",
  "whatsapp-ai-business-agent",
  "medical-technical-file-builder",
  "ai-customer-support",
]);

// Apply featured flag (already set inline above, this ensures consistency)
projects.forEach((p) => {
  p.featured = FEATURED_SLUGS.has(p.slug);
});

export const categoryLabels: Record<Project["category"], { en: string; nl: string }> = {
  "ai/ml": { en: "AI & ML", nl: "AI & ML" },
  professional: { en: "Web & app", nl: "Web & app" },
};

export const featuredProjects: Project[] = projects.filter((p) => p.featured);

export function getProjectBySlug(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}
