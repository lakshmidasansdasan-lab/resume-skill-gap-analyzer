import type { SkillCategory } from "../backend.d";

export const FALLBACK_TAXONOMY: SkillCategory[] = [
  {
    name: "Programming Languages",
    skills: [
      "JavaScript",
      "TypeScript",
      "Python",
      "Java",
      "C++",
      "C#",
      "Go",
      "Rust",
      "Swift",
      "Kotlin",
      "PHP",
      "Ruby",
      "Scala",
      "R",
      "MATLAB",
      "C",
    ],
  },
  {
    name: "Frameworks & Libraries",
    skills: [
      "React",
      "Angular",
      "Vue",
      "Node.js",
      "Express",
      "Django",
      "Flask",
      "Spring",
      ".NET",
      "Laravel",
      "Rails",
      "FastAPI",
      "Next.js",
      "Nuxt",
      "Svelte",
      "Remix",
    ],
  },
  {
    name: "Databases",
    skills: [
      "MySQL",
      "PostgreSQL",
      "MongoDB",
      "Redis",
      "SQLite",
      "Oracle",
      "Cassandra",
      "DynamoDB",
      "Firebase",
      "Supabase",
      "Elasticsearch",
      "Neo4j",
    ],
  },
  {
    name: "Cloud & DevOps",
    skills: [
      "AWS",
      "Azure",
      "GCP",
      "Docker",
      "Kubernetes",
      "Terraform",
      "Jenkins",
      "CI/CD",
      "DevOps",
      "Linux",
      "Git",
      "GitHub Actions",
      "ArgoCD",
      "Ansible",
    ],
  },
  {
    name: "Data Science & AI",
    skills: [
      "Machine Learning",
      "Deep Learning",
      "TensorFlow",
      "PyTorch",
      "Pandas",
      "NumPy",
      "Scikit-learn",
      "NLP",
      "Computer Vision",
      "Data Analysis",
      "Jupyter",
      "Keras",
      "OpenCV",
      "LLM",
      "Generative AI",
    ],
  },
  {
    name: "Design & UI",
    skills: [
      "Figma",
      "Adobe XD",
      "UI/UX",
      "Wireframing",
      "Prototyping",
      "CSS",
      "Tailwind",
      "Bootstrap",
      "Sass",
      "Storybook",
    ],
  },
  {
    name: "Soft Skills",
    skills: [
      "Communication",
      "Leadership",
      "Teamwork",
      "Problem Solving",
      "Critical Thinking",
      "Project Management",
      "Agile",
      "Scrum",
      "Kanban",
      "Mentoring",
      "Presentation",
    ],
  },
  {
    name: "Security",
    skills: [
      "Cybersecurity",
      "Penetration Testing",
      "OWASP",
      "Encryption",
      "Authentication",
      "OAuth",
      "JWT",
      "SSL",
      "Firewall",
      "SOC",
    ],
  },
  {
    name: "Mobile Development",
    skills: [
      "React Native",
      "Flutter",
      "iOS",
      "Android",
      "Swift",
      "Kotlin",
      "Xamarin",
      "Expo",
      "Ionic",
    ],
  },
  {
    name: "Testing",
    skills: [
      "Jest",
      "Pytest",
      "Cypress",
      "Selenium",
      "Unit Testing",
      "Integration Testing",
      "TDD",
      "BDD",
      "Playwright",
    ],
  },
];

function normalizeText(text: string): string {
  return text.toLowerCase();
}

function containsSkill(text: string, skill: string): boolean {
  const normalized = normalizeText(text);
  const skillLower = skill.toLowerCase();
  // Match whole word/phrase
  const pattern = new RegExp(
    `(?<![a-z0-9.])${skillLower.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-z0-9])`,
    "i",
  );
  return pattern.test(normalized);
}

export interface AnalysisResult {
  matchedSkills: string[];
  missingSkills: string[];
  employabilityScore: number;
  recommendations: string[];
}

export function analyzeSkillGap(
  resumeText: string,
  jobDescText: string,
  taxonomy: SkillCategory[],
): AnalysisResult {
  const allSkills = taxonomy.flatMap((cat) => cat.skills);

  const skillsInResume = allSkills.filter((skill) =>
    containsSkill(resumeText, skill),
  );
  const skillsInJob = allSkills.filter((skill) =>
    containsSkill(jobDescText, skill),
  );

  const matchedSkills = skillsInJob.filter((s) => skillsInResume.includes(s));
  const missingSkills = skillsInJob.filter((s) => !skillsInResume.includes(s));

  const total = matchedSkills.length + missingSkills.length;
  const employabilityScore =
    total === 0 ? 0 : Math.round((matchedSkills.length / total) * 100);

  const recommendations = missingSkills.map(
    (skill) =>
      `Consider learning ${skill} — it is in demand for this role. Explore courses on Coursera, Udemy, or freeCodeCamp to build proficiency.`,
  );

  return { matchedSkills, missingSkills, employabilityScore, recommendations };
}

export function generateRecordId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function extractJobTitle(jobDesc: string): string {
  const firstLine = jobDesc.split("\n")[0].trim();
  return firstLine.slice(0, 60) || "Untitled Position";
}
