export type AstronautPose =
  | "flag_plant"
  | "kneel_hero"
  | "salute"
  | "arms_crossed"
  | "low_g_hop"
  | "point_earth"
  | "tablet_scan"
  | "boulder_lean"
  | "fist_raise"
  | "seated_rim"
  | "power_stance"
  | "side_wave";

export interface SeniorProfile {
  id: string;
  index: number;
  callsign: string;
  name: string;
  initials: string;
  company: string;
  role: string;
  batch: string;
  location: string;
  note: string;
  linkedin: string;
  /** Optional portrait path inside /public/seniors/ e.g. "/seniors/harshvardhan.jpg" */
  photo?: string;
  pose: AstronautPose;
  /** Group photo world placement [x, yOffset, z] on the lunar hills */
  stagePos: [number, number, number];
  /** Slight natural inward turn toward the group camera (radians) */
  stageYaw: number;
}

export const PLACED_SENIORS: SeniorProfile[] = [
  // BACK ROW (5) — Elevated along the upper lunar ridge (z = -0.95..-1.05)
  {
    id: "sr-01",
    index: 0,
    callsign: "APOLLO-01",
    name: "Harshvardhan Garg",
    initials: "HG",
    company: "Microsoft",
    role: "Software Engineer · AI Platform",
    batch: "Class of 2025",
    location: "Hyderabad",
    note: "Led DATUM's first applied ML sprint and built our open campus evaluation harness.",
    linkedin: "https://linkedin.com",
    pose: "flag_plant",
    stagePos: [-3.35, 0, -0.92],
    stageYaw: 0.22,
  },
  // MID ROW (4) — Standing cleanly in the 4 gaps between the Back 5 (z = -0.05)
  {
    id: "sr-02",
    index: 1,
    callsign: "APOLLO-02",
    name: "Meera Nair",
    initials: "MN",
    company: "Amazon",
    role: "Data Engineer II",
    batch: "Class of 2025",
    location: "Bengaluru",
    note: "Architected DATUM's streaming analytics workshops and mentored 30+ juniors in SQL and distributed systems.",
    linkedin: "https://linkedin.com",
    pose: "power_stance",
    stagePos: [-2.52, 0, -0.04],
    stageYaw: 0.16,
  },
  // FRONT ROW (3) — Kneeling & seated low so their helmets sit below the mid row (z = +0.96)
  {
    id: "sr-03",
    index: 2,
    callsign: "APOLLO-03",
    name: "Yash Pratap",
    initials: "YP",
    company: "Google",
    role: "ML Engineer · Vision",
    batch: "Class of 2024",
    location: "Bengaluru",
    note: "Started the Vision Lab at GLA and took DATUM's edge-inference squad to Smart India Hackathon finals.",
    linkedin: "https://linkedin.com",
    pose: "kneel_hero",
    stagePos: [-1.68, 0, 0.96],
    stageYaw: 0.14,
  },
  {
    id: "sr-04",
    index: 3,
    callsign: "APOLLO-04",
    name: "Ananya Deshmukh",
    initials: "AD",
    company: "Atlassian",
    role: "Product Data Scientist",
    batch: "Class of 2025",
    location: "Bengaluru",
    note: "Ran weekly experimentation teardowns and brought statistical rigor to club hackathon submissions.",
    linkedin: "https://linkedin.com",
    pose: "low_g_hop",
    stagePos: [-1.68, 0, -1.02],
    stageYaw: 0.12,
  },
  {
    id: "sr-05",
    index: 4,
    callsign: "APOLLO-05",
    name: "Siddharth Bansal",
    initials: "SB",
    company: "Goldman Sachs",
    role: "Quantitative Strategist",
    batch: "Class of 2025",
    location: "Bengaluru",
    note: "Former DATUM President. Built the time-series forecasting track and Kaggle university cohorts.",
    linkedin: "https://linkedin.com",
    pose: "salute",
    stagePos: [-0.84, 0, -0.06],
    stageYaw: 0.06,
  },
  {
    id: "sr-06",
    index: 5,
    callsign: "APOLLO-06",
    name: "Neha Kulkarni",
    initials: "NK",
    company: "NVIDIA",
    role: "Deep Learning Engineer",
    batch: "Class of 2025",
    location: "Pune",
    note: "Former Technical Head. Guided student teams through PyTorch quantization and GPU profiling.",
    linkedin: "https://linkedin.com",
    pose: "point_earth",
    stagePos: [0.0, 0, -1.06],
    stageYaw: 0.02,
  },
  {
    id: "sr-07",
    index: 6,
    callsign: "APOLLO-07",
    name: "Kunal Rajput",
    initials: "KR",
    company: "Uber",
    role: "Backend & Data Systems",
    batch: "Class of 2025",
    location: "Hyderabad",
    note: "Engineered high-throughput telemetry backends and ran DATUM's semester systems design clinics.",
    linkedin: "https://linkedin.com",
    pose: "seated_rim",
    stagePos: [0.0, 0, 1.02],
    stageYaw: 0.0,
  },
  {
    id: "sr-08",
    index: 7,
    callsign: "APOLLO-08",
    name: "Ritika Chaturvedi",
    initials: "RC",
    company: "Adobe",
    role: "Applied Scientist · GenAI",
    batch: "Class of 2024",
    location: "Noida",
    note: "Pioneered multimodal retrieval projects in the club and co-authored two campus research papers.",
    linkedin: "https://linkedin.com",
    pose: "arms_crossed",
    stagePos: [0.84, 0, -0.06],
    stageYaw: -0.06,
  },
  {
    id: "sr-09",
    index: 8,
    callsign: "APOLLO-09",
    name: "Prakhar Tiwari",
    initials: "PT",
    company: "Razorpay",
    role: "Risk & ML Engineer",
    batch: "Class of 2025",
    location: "Bengaluru",
    note: "Built FinPulse anomaly detection prototypes and led DATUM's FinTech modeling track.",
    linkedin: "https://linkedin.com",
    pose: "tablet_scan",
    stagePos: [1.68, 0, 0.96],
    stageYaw: -0.14,
  },
  {
    id: "sr-10",
    index: 9,
    callsign: "APOLLO-10",
    name: "Shreya Malhotra",
    initials: "SM",
    company: "Flipkart",
    role: "Data Scientist · Search",
    batch: "Class of 2025",
    location: "Bengaluru",
    note: "Designed DATUM's semantic search workshops and led the women-in-ML mentorship circle.",
    linkedin: "https://linkedin.com",
    pose: "fist_raise",
    stagePos: [1.68, 0, -1.02],
    stageYaw: -0.12,
  },
  {
    id: "sr-11",
    index: 10,
    callsign: "APOLLO-11",
    name: "Ayush Khandelwal",
    initials: "AK",
    company: "Oracle",
    role: "Cloud Data Platform Engineer",
    batch: "Class of 2024",
    location: "Hyderabad",
    note: "Maintained club infrastructure, CI/CD templates, and Dockerized hackathon evaluation runners.",
    linkedin: "https://linkedin.com",
    pose: "side_wave",
    stagePos: [2.52, 0, -0.04],
    stageYaw: -0.16,
  },
  {
    id: "sr-12",
    index: 11,
    callsign: "APOLLO-12",
    name: "Tanishq Agrawal",
    initials: "TA",
    company: "Zomato",
    role: "MLOps & Ranking Engineer",
    batch: "Class of 2025",
    location: "Gurugram",
    note: "Turned notebook experiments into low-latency ranking demos and coached freshmen on production ML.",
    linkedin: "https://linkedin.com",
    pose: "boulder_lean",
    stagePos: [3.35, 0, -0.92],
    stageYaw: -0.22,
  },
];