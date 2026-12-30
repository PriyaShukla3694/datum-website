export type TeamId = "tech" | "events" | "media" | "design" | "pr";

export interface LeaderProfile {
  id: string;
  code: string;
  title: "President" | "Vice President" | "General Manager";
  name: string;
  initials: string;
  year: string;
  focus: string;
  bio: string;
  github?: string;
  linkedin?: string;
}

export interface PersonProfile {
  id: string;
  name: string;
  initials: string;
  role: string;
  year: string;
  specialty: string;
  github?: string;
  linkedin?: string;
}

export interface TeamManifest {
  id: TeamId;
  index: number;
  code: string;
  moonName: string;
  name: string;
  shortName: string;
  graphicName: string;
  tagline: string;
  mission: string;
  coHeads: [PersonProfile, PersonProfile];
  members: PersonProfile[];
}

export const LEADERSHIP: LeaderProfile[] = [
  {
    id: "lead-vp",
    code: "EXEC-02",
    title: "Vice President",
    name: "Priya Shukla",
    initials: "PS",
    year: "3rd Year · B.Tech CS",
    focus: "Product Strategy & Technical Operations",
    bio: "Oversees cross-team project delivery, partnerships, and semester build sprints across DATUM.",
    github: "https://github.com",
    linkedin: "https://linkedin.com",
  },
  {
    id: "lead-pres",
    code: "EXEC-01",
    title: "President",
    name: "Aarav Sharma",
    initials: "AS",
    year: "3rd Year · B.Tech CS",
    focus: "Applied ML & Club Vision",
    bio: "Leads DATUM's research roadmap, national hackathon squads, and departmental collaboration at GLA University.",
    github: "https://github.com",
    linkedin: "https://linkedin.com",
  },
  {
    id: "lead-gm",
    code: "EXEC-03",
    title: "General Manager",
    name: "Rohan Verma",
    initials: "RV",
    year: "3rd Year · B.Tech CS",
    focus: "Operations, Logistics & Governance",
    bio: "Coordinates internal execution, university permissions, cohort onboarding, and resource allocation.",
    linkedin: "https://linkedin.com",
  },
];

export const TEAMS: TeamManifest[] = [
  {
    id: "tech",
    index: 0,
    code: "MOON-01",
    moonName: "KRONOS-I",
    name: "Tech Team",
    shortName: "Tech",
    graphicName: "CODE MATRIX",
    tagline: "Full-stack platforms, ML pipelines & core systems",
    mission:
      "Engineers DATUM's web infrastructure, applied machine learning demos, open-source tooling, and hackathon prototypes.",
    coHeads: [
      {
        id: "t-ch1",
        name: "Aditya Tiwari",
        initials: "AT",
        role: "Co-Head · Tech Team",
        year: "3rd Year · B.Tech CS",
        specialty: "Distributed APIs & Backend Security",
        github: "https://github.com",
        linkedin: "https://linkedin.com",
      },
      {
        id: "t-ch2",
        name: "Devansh Mishra",
        initials: "DM",
        role: "Co-Head · Tech Team",
        year: "3rd Year · B.Tech CS",
        specialty: "Applied ML & Edge Inference",
        github: "https://github.com",
        linkedin: "https://linkedin.com",
      },
    ],
    members: [
      {
        id: "t-m1",
        name: "Teeya Gupta",
        initials: "TG",
        role: "Core Member",
        year: "2nd Year · B.Tech CS",
        specialty: "Data APIs & Cloud Pipelines",
        github: "https://github.com",
      },
      {
        id: "t-m2",
        name: "Kapil Chaudhary",
        initials: "KC",
        role: "Core Member",
        year: "2nd Year · B.Tech CS",
        specialty: "Systems & Load Testing",
        github: "https://github.com",
      },
      {
        id: "t-m3",
        name: "Ananya Singh",
        initials: "AS",
        role: "Core Member",
        year: "2nd Year · B.Tech CS",
        specialty: "Full-Stack Web & Tooling",
        github: "https://github.com",
      },
      {
        id: "t-m4",
        name: "Akshat Jaiswal",
        initials: "AJ",
        role: "Core Member",
        year: "1st Year · B.Tech CS",
        specialty: "WebGL, Shaders & Interactive Systems",
        github: "https://github.com",
      },
      {
        id: "t-m5",
        name: "Ishita Agarwal",
        initials: "IA",
        role: "Core Member",
        year: "2nd Year · B.Tech CS",
        specialty: "NLP & Semantic Retrieval",
        github: "https://github.com",
      },
    ],
  },
  {
    id: "events",
    index: 1,
    code: "MOON-02",
    moonName: "VELA-II",
    name: "Event Management",
    shortName: "Events",
    graphicName: "STAGE BEACON",
    tagline: "Hackathons, workshops & flagship campus sprints",
    mission:
      "Plans and executes every seminar, 24-hour AI sprint, speaker session, and end-of-semester showcase across GLA.",
    coHeads: [
      {
        id: "e-ch1",
        name: "Siddharth Chauhan",
        initials: "SC",
        role: "Co-Head · Event Management",
        year: "3rd Year · B.Tech CS",
        specialty: "Hackathon Operations & Scheduling",
        linkedin: "https://linkedin.com",
      },
      {
        id: "e-ch2",
        name: "Megha Saxena",
        initials: "MS",
        role: "Co-Head · Event Management",
        year: "3rd Year · B.Tech CS",
        specialty: "Stage Production & Speaker Coordination",
        linkedin: "https://linkedin.com",
      },
    ],
    members: [
      {
        id: "e-m1",
        name: "Pranav Dixit",
        initials: "PD",
        role: "Core Member",
        year: "2nd Year · B.Tech CS",
        specialty: "Venue & Logistics Ops",
      },
      {
        id: "e-m2",
        name: "Riya Malhotra",
        initials: "RM",
        role: "Core Member",
        year: "2nd Year · B.Tech CS",
        specialty: "Participant Experience & Check-in",
      },
      {
        id: "e-m3",
        name: "Harshit Yadav",
        initials: "HY",
        role: "Core Member",
        year: "2nd Year · B.Tech CS",
        specialty: "Audio-Visual & Auditorium Setup",
      },
      {
        id: "e-m4",
        name: "Tanvi Garg",
        initials: "TG",
        role: "Core Member",
        year: "1st Year · B.Tech CS",
        specialty: "Workshop Coordination",
      },
    ],
  },
  {
    id: "media",
    index: 2,
    code: "MOON-03",
    moonName: "LYRA-III",
    name: "Media and Video Editing",
    shortName: "Media & Video",
    graphicName: "CINEMA OPTICS",
    tagline: "Aftermovies, motion reels & live event coverage",
    mission:
      "Captures DATUM's energy through sharp event cinematography, kinetic launch teasers, and technical recap reels.",
    coHeads: [
      {
        id: "m-ch1",
        name: "Karanveer Singh",
        initials: "KS",
        role: "Co-Head · Media & Video",
        year: "3rd Year · B.Tech CS",
        specialty: "Cinematography & Color Grading",
        linkedin: "https://linkedin.com",
      },
      {
        id: "m-ch2",
        name: "Nandini Joshi",
        initials: "NJ",
        role: "Co-Head · Media & Video",
        year: "3rd Year · B.Tech CS",
        specialty: "Motion Graphics & Sound Design",
        linkedin: "https://linkedin.com",
      },
    ],
    members: [
      {
        id: "m-m1",
        name: "Arjun Bhardwaj",
        initials: "AB",
        role: "Core Member",
        year: "2nd Year · B.Tech CS",
        specialty: "Aftermovies & Fast-Cut Edits",
      },
      {
        id: "m-m2",
        name: "Sanya Kapoor",
        initials: "SK",
        role: "Core Member",
        year: "2nd Year · B.Tech CS",
        specialty: "Event Photography & Lighting",
      },
      {
        id: "m-m3",
        name: "Vikramaditya Rao",
        initials: "VR",
        role: "Core Member",
        year: "2nd Year · B.Tech CS",
        specialty: "3D Teasers & Transitions",
      },
      {
        id: "m-m4",
        name: "Kritika Dubey",
        initials: "KD",
        role: "Core Member",
        year: "1st Year · B.Tech CS",
        specialty: "Short-Form Reels & Coverage",
      },
    ],
  },
  {
    id: "design",
    index: 3,
    code: "MOON-04",
    moonName: "NOVA-IV",
    name: "Design Team",
    shortName: "Design",
    graphicName: "BEZIER NIB",
    tagline: "Visual identity, UI craft & editorial systems",
    mission:
      "Defines DATUM's unmistakable visual craft across digital interfaces, event posters, stage backdrops, and brand kits.",
    coHeads: [
      {
        id: "d-ch1",
        name: "Alankrita Joshi",
        initials: "AJ",
        role: "Co-Head · Design Team",
        year: "3rd Year · B.Tech CS",
        specialty: "Design Systems & UI Architecture",
        github: "https://github.com",
        linkedin: "https://linkedin.com",
      },
      {
        id: "d-ch2",
        name: "Utkarsh Jain",
        initials: "UJ",
        role: "Co-Head · Design Team",
        year: "3rd Year · B.Tech CS",
        specialty: "Editorial Typography & Brand Art",
        linkedin: "https://linkedin.com",
      },
    ],
    members: [
      {
        id: "d-m1",
        name: "Aanya Srivastava",
        initials: "AS",
        role: "Core Member",
        year: "2nd Year · B.Tech CS",
        specialty: "Interface Prototyping & Figma",
      },
      {
        id: "d-m2",
        name: "Raghavendra Singh",
        initials: "RS",
        role: "Core Member",
        year: "2nd Year · B.Tech CS",
        specialty: "3D Key Visuals & Posters",
      },
      {
        id: "d-m3",
        name: "Sneha Bansal",
        initials: "SB",
        role: "Core Member",
        year: "2nd Year · B.Tech CS",
        specialty: "Social Systems & Illustrations",
      },
      {
        id: "d-m4",
        name: "Yuvraj Mehta",
        initials: "YM",
        role: "Core Member",
        year: "1st Year · B.Tech CS",
        specialty: "Micro-Interactions & Motion",
      },
    ],
  },
  {
    id: "pr",
    index: 4,
    code: "MOON-05",
    moonName: "ECHO-V",
    name: "PR Team",
    shortName: "PR",
    graphicName: "SIGNAL ARRAY",
    tagline: "Outreach, sponsorships & campus community voice",
    mission:
      "Connects DATUM with industry speakers, partner clubs, sponsors, and incoming student cohorts across Uttar Pradesh.",
    coHeads: [
      {
        id: "p-ch1",
        name: "Vanshika Agarwal",
        initials: "VA",
        role: "Co-Head · PR Team",
        year: "3rd Year · B.Tech CS",
        specialty: "Industry Outreach & Sponsorships",
        linkedin: "https://linkedin.com",
      },
      {
        id: "p-ch2",
        name: "Ayushman Trivedi",
        initials: "AT",
        role: "Co-Head · PR Team",
        year: "3rd Year · B.Tech CS",
        specialty: "Campus Communications & Partnerships",
        linkedin: "https://linkedin.com",
      },
    ],
    members: [
      {
        id: "p-m1",
        name: "Diya Sharma",
        initials: "DS",
        role: "Core Member",
        year: "2nd Year · B.Tech CS",
        specialty: "Community Growth & Announcements",
      },
      {
        id: "p-m2",
        name: "Manan Gupta",
        initials: "MG",
        role: "Core Member",
        year: "2nd Year · B.Tech CS",
        specialty: "Inter-College Collaborations",
      },
      {
        id: "p-m3",
        name: "Palak Verma",
        initials: "PV",
        role: "Core Member",
        year: "2nd Year · B.Tech CS",
        specialty: "Editorial Copy & Social Voice",
      },
      {
        id: "p-m4",
        name: "Shaurya Pratap",
        initials: "SP",
        role: "Core Member",
        year: "1st Year · B.Tech CS",
        specialty: "Freshman Outreach & Drives",
      },
    ],
  },
];