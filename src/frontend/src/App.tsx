import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Toaster } from "@/components/ui/sonner";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  Clock,
  Lightbulb,
  Loader2,
  LogIn,
  LogOut,
  Save,
  Sparkles,
  Trash2,
  TrendingUp,
  XCircle,
  Zap,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import type { AnalysisRecord, SkillCategory } from "./backend.d";
import { ScoreGauge } from "./components/ScoreGauge";
import { useActor } from "./hooks/useActor";
import { useInternetIdentity } from "./hooks/useInternetIdentity";
import {
  type AnalysisResult,
  FALLBACK_TAXONOMY,
  analyzeSkillGap,
  extractJobTitle,
  generateRecordId,
} from "./lib/skillAnalysis";

// ─── Skill Taxonomy Query ────────────────────────────────────────────────────
function useSkillTaxonomy() {
  const { actor, isFetching } = useActor();
  return useQuery<SkillCategory[]>({
    queryKey: ["skillTaxonomy"],
    queryFn: async () => {
      if (!actor) return FALLBACK_TAXONOMY;
      try {
        const result = await actor.getSkillTaxonomy();
        return result.length > 0 ? result : FALLBACK_TAXONOMY;
      } catch {
        return FALLBACK_TAXONOMY;
      }
    },
    enabled: !!actor && !isFetching,
    initialData: FALLBACK_TAXONOMY,
    staleTime: 1000 * 60 * 10,
  });
}

function useAnalysisRecords(enabled: boolean) {
  const { actor, isFetching } = useActor();
  return useQuery<AnalysisRecord[]>({
    queryKey: ["analysisRecords"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAnalysisRecords();
    },
    enabled: enabled && !!actor && !isFetching,
  });
}

// ─── SDG Badges ──────────────────────────────────────────────────────────────
const SDG_COLORS: Record<string, { bg: string; text: string; border: string }> =
  {
    "SDG 4": {
      bg: "rgba(197,25,45,0.15)",
      text: "#e8404d",
      border: "rgba(197,25,45,0.4)",
    },
    "SDG 8": {
      bg: "rgba(162,25,66,0.15)",
      text: "#c44468",
      border: "rgba(162,25,66,0.4)",
    },
    "SDG 9": {
      bg: "rgba(253,105,37,0.15)",
      text: "#fd6925",
      border: "rgba(253,105,37,0.4)",
    },
  };

const SDG_BADGES = [
  { id: "SDG 4", label: "SDG 4", title: "Quality Education", icon: "🎓" },
  {
    id: "SDG 8",
    label: "SDG 8",
    title: "Decent Work & Economic Growth",
    icon: "💼",
  },
  {
    id: "SDG 9",
    label: "SDG 9",
    title: "Industry, Innovation & Infrastructure",
    icon: "🏭",
  },
];

const RESUME_PLACEHOLDER =
  "Paste your resume content here...\n\nExample:\nJohn Doe | Software Engineer\nExperience with React, TypeScript, Node.js\nProficient in PostgreSQL and Docker\nStrong communication and leadership skills...";

const JOB_PLACEHOLDER =
  "Paste the job description here...\n\nExample:\nSenior Full-Stack Developer\nRequired Skills: React, TypeScript, Python, AWS\nExperience with PostgreSQL, Redis, Docker\nKnowledge of CI/CD pipelines and Agile...";

// ─── Main App ────────────────────────────────────────────────────────────────
export default function App() {
  const { login, clear, loginStatus, identity, isInitializing } =
    useInternetIdentity();
  const { actor } = useActor();
  const queryClient = useQueryClient();
  const isLoggedIn = !!identity;
  const isLoggingIn = loginStatus === "logging-in";

  const { data: taxonomy = FALLBACK_TAXONOMY } = useSkillTaxonomy();
  const { data: historyRecords = [], isLoading: historyLoading } =
    useAnalysisRecords(isLoggedIn);

  const [resumeText, setResumeText] = useState("");
  const [jobDescText, setJobDescText] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [activeTab, setActiveTab] = useState("analyzer");

  const resultsRef = useRef<HTMLDivElement>(null);
  const analyzerRef = useRef<HTMLDivElement>(null);

  const saveMutation = useMutation({
    mutationFn: async (record: AnalysisRecord) => {
      if (!actor) throw new Error("Not connected");
      await actor.saveAnalysisRecord(record);
    },
    onSuccess: () => {
      toast.success("Analysis saved successfully!");
      queryClient.invalidateQueries({ queryKey: ["analysisRecords"] });
    },
    onError: () => {
      toast.error("Failed to save analysis.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (recordId: string) => {
      if (!actor) throw new Error("Not connected");
      await actor.deleteAnalysisRecord(recordId);
    },
    onSuccess: () => {
      toast.success("Record deleted.");
      queryClient.invalidateQueries({ queryKey: ["analysisRecords"] });
    },
    onError: () => {
      toast.error("Failed to delete record.");
    },
  });

  const handleAnalyze = useCallback(async () => {
    if (!resumeText.trim() || !jobDescText.trim()) {
      toast.error("Please provide both a resume and job description.");
      return;
    }
    setIsAnalyzing(true);
    await new Promise((r) => setTimeout(r, 800));
    const analysis = analyzeSkillGap(resumeText, jobDescText, taxonomy);
    setResult(analysis);
    setIsAnalyzing(false);
    setTimeout(() => {
      resultsRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 100);
  }, [resumeText, jobDescText, taxonomy]);

  const handleSave = useCallback(() => {
    if (!result) return;
    const record: AnalysisRecord = {
      id: generateRecordId(),
      jobTitle: extractJobTitle(jobDescText),
      resumeSnippet: resumeText.slice(0, 200),
      matchedSkills: result.matchedSkills,
      missingSkills: result.missingSkills,
      employabilityScore: BigInt(result.employabilityScore),
      recommendations: result.recommendations,
      timestamp: BigInt(Date.now()) * BigInt(1_000_000),
    };
    saveMutation.mutate(record);
  }, [result, resumeText, jobDescText, saveMutation]);

  const scrollToAnalyzer = () => {
    analyzerRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const formatDate = (timestamp: bigint) => {
    const ms = Number(timestamp / BigInt(1_000_000));
    return new Date(ms).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <div className="min-h-screen bg-mesh font-sans">
      <Toaster position="top-right" />

      {/* ── Header ──────────────────────────────────────────── */}
      <header
        className="sticky top-0 z-50 border-b border-border/50"
        style={{
          background: "oklch(0.13 0.02 260 / 0.9)",
          backdropFilter: "blur(12px)",
        }}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{
                background: "oklch(0.72 0.18 195 / 0.2)",
                border: "1px solid oklch(0.72 0.18 195 / 0.4)",
              }}
            >
              <Zap
                className="w-4 h-4"
                style={{ color: "oklch(0.72 0.18 195)" }}
              />
            </div>
            <span
              className="font-display font-bold text-xl tracking-tight"
              style={{ color: "oklch(0.93 0.01 260)" }}
            >
              SkillBridge
            </span>
          </div>
          <nav className="flex items-center gap-3">
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList
                className="h-9"
                style={{ background: "oklch(0.2 0.025 260)" }}
              >
                <TabsTrigger
                  value="analyzer"
                  className="text-xs"
                  data-ocid="analyzer.tab"
                >
                  Analyzer
                </TabsTrigger>
                <TabsTrigger
                  value="history"
                  className="text-xs"
                  data-ocid="history.tab"
                >
                  History
                </TabsTrigger>
              </TabsList>
            </Tabs>
            {isInitializing ? (
              <div className="w-20 h-9 shimmer rounded-md" />
            ) : isLoggedIn ? (
              <Button
                variant="outline"
                size="sm"
                onClick={clear}
                data-ocid="auth.logout_button"
                className="gap-1.5 border-border/60 hover:border-border"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={login}
                disabled={isLoggingIn}
                data-ocid="auth.login_button"
                style={{
                  background: "oklch(0.72 0.18 195)",
                  color: "oklch(0.12 0.02 260)",
                }}
                className="gap-1.5 font-semibold hover:opacity-90"
              >
                {isLoggingIn ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <LogIn className="w-3.5 h-3.5" />
                )}
                <span className="hidden sm:inline">Login</span>
              </Button>
            )}
          </nav>
        </div>
      </header>

      {/* ── Analyzer Tab ────────────────────────────────────── */}
      {activeTab === "analyzer" && (
        <main>
          {/* Hero */}
          <section className="relative overflow-hidden">
            <div className="absolute inset-0 grid-pattern opacity-40" />
            <div className="absolute inset-0 opacity-20">
              <img
                src="/assets/generated/hero-skillbridge.dim_1200x500.jpg"
                alt=""
                className="w-full h-full object-cover"
              />
            </div>
            <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-20 sm:py-32">
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7 }}
                className="max-w-3xl"
              >
                <div
                  className="inline-flex items-center gap-2 mb-6 px-3 py-1.5 rounded-full text-xs font-semibold"
                  style={{
                    background: "oklch(0.72 0.18 195 / 0.15)",
                    border: "1px solid oklch(0.72 0.18 195 / 0.35)",
                    color: "oklch(0.72 0.18 195)",
                  }}
                >
                  <Sparkles className="w-3 h-3" />
                  AI-Powered Career Intelligence
                </div>
                <h1 className="font-display font-bold text-5xl sm:text-7xl leading-none tracking-tight mb-4">
                  <span style={{ color: "oklch(0.93 0.01 260)" }}>Skill</span>
                  <span
                    className="glow-text"
                    style={{ color: "oklch(0.72 0.18 195)" }}
                  >
                    Bridge
                  </span>
                </h1>
                <p
                  className="text-xl sm:text-2xl font-display font-medium mb-3"
                  style={{ color: "oklch(0.75 0.04 260)" }}
                >
                  Resume Skill Gap Analyzer
                </p>
                <p
                  className="text-base sm:text-lg mb-8 max-w-xl"
                  style={{ color: "oklch(0.6 0.03 260)" }}
                >
                  Instantly identify the gap between your current skills and
                  what employers need. Get personalized recommendations to
                  accelerate your career readiness.
                </p>

                <div className="flex flex-wrap gap-2 mb-10">
                  {SDG_BADGES.map((sdg) => {
                    const c = SDG_COLORS[sdg.id];
                    return (
                      <div
                        key={sdg.id}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold"
                        style={{
                          background: c.bg,
                          color: c.text,
                          border: `1px solid ${c.border}`,
                        }}
                      >
                        <span>{sdg.icon}</span>
                        <span className="font-bold">{sdg.label}</span>
                        <span className="hidden sm:inline opacity-80">
                          — {sdg.title}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <Button
                  size="lg"
                  onClick={scrollToAnalyzer}
                  data-ocid="hero.primary_button"
                  className="gap-2 font-semibold text-base h-12 px-8 glow-cyan transition-all hover:scale-105"
                  style={{
                    background: "oklch(0.72 0.18 195)",
                    color: "oklch(0.12 0.02 260)",
                  }}
                >
                  Analyze My Resume
                  <ChevronRight className="w-5 h-5" />
                </Button>
              </motion.div>

              {/* Floating stats */}
              <motion.div
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4, duration: 0.7 }}
                className="hidden lg:flex absolute right-6 top-1/2 -translate-y-1/2 flex-col gap-3"
              >
                {[
                  {
                    icon: TrendingUp,
                    label: "Employability Score",
                    value: "0–100%",
                  },
                  {
                    icon: CheckCircle2,
                    label: "Skills Matched",
                    value: "Instant",
                  },
                  {
                    icon: Lightbulb,
                    label: "Recommendations",
                    value: "AI-Powered",
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="glass-card rounded-xl p-4 flex items-center gap-3 w-56"
                  >
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{ background: "oklch(0.72 0.18 195 / 0.2)" }}
                    >
                      <stat.icon
                        className="w-4 h-4"
                        style={{ color: "oklch(0.72 0.18 195)" }}
                      />
                    </div>
                    <div>
                      <p
                        className="text-xs"
                        style={{ color: "oklch(0.55 0.03 260)" }}
                      >
                        {stat.label}
                      </p>
                      <p
                        className="text-sm font-semibold"
                        style={{ color: "oklch(0.85 0.02 260)" }}
                      >
                        {stat.value}
                      </p>
                    </div>
                  </div>
                ))}
              </motion.div>
            </div>
          </section>

          {/* Analyzer */}
          <section
            ref={analyzerRef}
            className="max-w-6xl mx-auto px-4 sm:px-6 py-16"
          >
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <div className="text-center mb-10">
                <h2
                  className="font-display font-bold text-3xl sm:text-4xl mb-3"
                  style={{ color: "oklch(0.93 0.01 260)" }}
                >
                  Analyze Your Fit
                </h2>
                <p style={{ color: "oklch(0.6 0.03 260)" }}>
                  Paste your resume and a job description to get an instant
                  skill gap analysis
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
                <div className="glass-card rounded-2xl p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <div
                      className="w-7 h-7 rounded-md flex items-center justify-center"
                      style={{ background: "oklch(0.55 0.22 280 / 0.2)" }}
                    >
                      <BookOpen
                        className="w-3.5 h-3.5"
                        style={{ color: "oklch(0.72 0.2 280)" }}
                      />
                    </div>
                    <span
                      className="font-display font-semibold text-sm"
                      style={{ color: "oklch(0.85 0.02 260)" }}
                    >
                      Your Resume
                    </span>
                  </div>
                  <Textarea
                    data-ocid="analyzer.resume_textarea"
                    value={resumeText}
                    onChange={(e) => setResumeText(e.target.value)}
                    placeholder={RESUME_PLACEHOLDER}
                    className="min-h-64 resize-none text-sm border-0 bg-transparent focus-visible:ring-1 focus-visible:ring-primary/50"
                    style={{
                      color: "oklch(0.85 0.02 260)",
                      caretColor: "oklch(0.72 0.18 195)",
                    }}
                  />
                </div>

                <div className="glass-card rounded-2xl p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <div
                      className="w-7 h-7 rounded-md flex items-center justify-center"
                      style={{ background: "oklch(0.72 0.18 195 / 0.2)" }}
                    >
                      <Briefcase
                        className="w-3.5 h-3.5"
                        style={{ color: "oklch(0.72 0.18 195)" }}
                      />
                    </div>
                    <span
                      className="font-display font-semibold text-sm"
                      style={{ color: "oklch(0.85 0.02 260)" }}
                    >
                      Job Description
                    </span>
                  </div>
                  <Textarea
                    data-ocid="analyzer.jobdesc_textarea"
                    value={jobDescText}
                    onChange={(e) => setJobDescText(e.target.value)}
                    placeholder={JOB_PLACEHOLDER}
                    className="min-h-64 resize-none text-sm border-0 bg-transparent focus-visible:ring-1 focus-visible:ring-primary/50"
                    style={{
                      color: "oklch(0.85 0.02 260)",
                      caretColor: "oklch(0.72 0.18 195)",
                    }}
                  />
                </div>
              </div>

              <div className="flex justify-center">
                <Button
                  size="lg"
                  onClick={handleAnalyze}
                  disabled={isAnalyzing}
                  data-ocid="analyzer.submit_button"
                  className="gap-2.5 font-semibold text-base px-10 glow-cyan transition-all hover:scale-105 disabled:scale-100"
                  style={{
                    background: "oklch(0.72 0.18 195)",
                    color: "oklch(0.12 0.02 260)",
                  }}
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Zap className="w-5 h-5" />
                      Analyze Skill Gap
                    </>
                  )}
                </Button>
              </div>
            </motion.div>
          </section>

          {/* Results */}
          <AnimatePresence>
            {result && (
              <motion.section
                ref={resultsRef}
                data-ocid="results.section"
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.6 }}
                className="max-w-6xl mx-auto px-4 sm:px-6 pb-20"
              >
                <div className="mb-8 text-center">
                  <h2
                    className="font-display font-bold text-3xl sm:text-4xl mb-2"
                    style={{ color: "oklch(0.93 0.01 260)" }}
                  >
                    Analysis Results
                  </h2>
                  <p style={{ color: "oklch(0.6 0.03 260)" }}>
                    Here&#39;s how your skills match up with the job
                    requirements
                  </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">
                  <div className="glass-card rounded-2xl p-8 flex flex-col items-center justify-center lg:col-span-1">
                    <p
                      className="font-display font-semibold text-sm mb-4"
                      style={{ color: "oklch(0.6 0.03 260)" }}
                    >
                      Employability Score
                    </p>
                    <ScoreGauge score={result.employabilityScore} />
                  </div>

                  <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="glass-card rounded-2xl p-6">
                      <div className="flex items-center gap-2 mb-4">
                        <CheckCircle2
                          className="w-5 h-5"
                          style={{ color: "#22d3a5" }}
                        />
                        <span
                          className="font-display font-semibold"
                          style={{ color: "oklch(0.85 0.02 260)" }}
                        >
                          Matched Skills
                        </span>
                        <span
                          className="ml-auto text-2xl font-bold font-display"
                          style={{ color: "#22d3a5" }}
                        >
                          {result.matchedSkills.length}
                        </span>
                      </div>
                      {result.matchedSkills.length === 0 ? (
                        <p
                          className="text-sm"
                          style={{ color: "oklch(0.55 0.03 260)" }}
                        >
                          No matching skills found
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
                          {result.matchedSkills.map((skill) => (
                            <span
                              key={skill}
                              className="skill-chip px-2.5 py-1 rounded-full text-xs font-medium"
                              style={{
                                background: "rgba(34,211,165,0.15)",
                                color: "#22d3a5",
                                border: "1px solid rgba(34,211,165,0.35)",
                              }}
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="glass-card rounded-2xl p-6">
                      <div className="flex items-center gap-2 mb-4">
                        <XCircle
                          className="w-5 h-5"
                          style={{ color: "#f05540" }}
                        />
                        <span
                          className="font-display font-semibold"
                          style={{ color: "oklch(0.85 0.02 260)" }}
                        >
                          Missing Skills
                        </span>
                        <span
                          className="ml-auto text-2xl font-bold font-display"
                          style={{ color: "#f05540" }}
                        >
                          {result.missingSkills.length}
                        </span>
                      </div>
                      {result.missingSkills.length === 0 ? (
                        <p
                          className="text-sm"
                          style={{ color: "oklch(0.55 0.03 260)" }}
                        >
                          All required skills matched! 🎉
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
                          {result.missingSkills.map((skill) => (
                            <span
                              key={skill}
                              className="skill-chip px-2.5 py-1 rounded-full text-xs font-medium"
                              style={{
                                background: "rgba(240,85,64,0.15)",
                                color: "#f05540",
                                border: "1px solid rgba(240,85,64,0.35)",
                              }}
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {result.recommendations.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="glass-card rounded-2xl p-6 mb-6"
                  >
                    <div className="flex items-center gap-2 mb-5">
                      <Lightbulb
                        className="w-5 h-5"
                        style={{ color: "#f0bb40" }}
                      />
                      <h3
                        className="font-display font-semibold text-lg"
                        style={{ color: "oklch(0.85 0.02 260)" }}
                      >
                        Recommendations
                      </h3>
                    </div>
                    <ol className="space-y-3">
                      {result.recommendations.map((rec, i) => (
                        <motion.li
                          key={rec}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.1 * i }}
                          className="flex gap-3 text-sm"
                          style={{ color: "oklch(0.75 0.02 260)" }}
                        >
                          <span
                            className="flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
                            style={{
                              background: "oklch(0.72 0.18 195 / 0.2)",
                              color: "oklch(0.72 0.18 195)",
                            }}
                          >
                            {i + 1}
                          </span>
                          <span className="pt-0.5">{rec}</span>
                        </motion.li>
                      ))}
                    </ol>
                  </motion.div>
                )}

                <div className="flex justify-center">
                  {isLoggedIn ? (
                    <Button
                      size="lg"
                      onClick={handleSave}
                      disabled={saveMutation.isPending}
                      data-ocid="results.save_button"
                      className="gap-2 font-semibold"
                      style={{
                        background: "oklch(0.55 0.22 280)",
                        color: "white",
                      }}
                    >
                      {saveMutation.isPending ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      {saveMutation.isPending ? "Saving..." : "Save Analysis"}
                    </Button>
                  ) : (
                    <div className="glass-card rounded-2xl p-6 flex flex-col items-center gap-3 text-center max-w-sm">
                      <Award
                        className="w-8 h-8"
                        style={{ color: "oklch(0.72 0.18 195)" }}
                      />
                      <p
                        className="font-semibold"
                        style={{ color: "oklch(0.85 0.02 260)" }}
                      >
                        Save your analysis
                      </p>
                      <p
                        className="text-sm"
                        style={{ color: "oklch(0.6 0.03 260)" }}
                      >
                        Login to save your results and track your progress over
                        time.
                      </p>
                      <Button
                        onClick={login}
                        disabled={isLoggingIn}
                        data-ocid="results.save_button"
                        className="gap-2 font-semibold mt-1"
                        style={{
                          background: "oklch(0.72 0.18 195)",
                          color: "oklch(0.12 0.02 260)",
                        }}
                      >
                        {isLoggingIn ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <LogIn className="w-4 h-4" />
                        )}
                        Login to Save
                      </Button>
                    </div>
                  )}
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </main>
      )}

      {/* ── History Tab ─────────────────────────────────────── */}
      {activeTab === "history" && (
        <main className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <div className="mb-8">
              <h2
                className="font-display font-bold text-3xl sm:text-4xl mb-2"
                style={{ color: "oklch(0.93 0.01 260)" }}
              >
                Analysis History
              </h2>
              <p style={{ color: "oklch(0.6 0.03 260)" }}>
                Your saved skill gap analyses
              </p>
            </div>

            {!isLoggedIn ? (
              <div className="glass-card rounded-2xl p-12 flex flex-col items-center gap-4 text-center">
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center"
                  style={{ background: "oklch(0.72 0.18 195 / 0.15)" }}
                >
                  <LogIn
                    className="w-6 h-6"
                    style={{ color: "oklch(0.72 0.18 195)" }}
                  />
                </div>
                <h3
                  className="font-display font-semibold text-xl"
                  style={{ color: "oklch(0.85 0.02 260)" }}
                >
                  Login Required
                </h3>
                <p
                  className="max-w-sm"
                  style={{ color: "oklch(0.6 0.03 260)" }}
                >
                  Sign in to access your analysis history and track your skill
                  development journey over time.
                </p>
                <Button
                  onClick={login}
                  disabled={isLoggingIn}
                  className="gap-2 font-semibold mt-2"
                  style={{
                    background: "oklch(0.72 0.18 195)",
                    color: "oklch(0.12 0.02 260)",
                  }}
                  data-ocid="auth.login_button"
                >
                  {isLoggingIn ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <LogIn className="w-4 h-4" />
                  )}
                  Login
                </Button>
              </div>
            ) : historyLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="glass-card rounded-2xl p-6 h-48 shimmer"
                    data-ocid="history.loading_state"
                  />
                ))}
              </div>
            ) : historyRecords.length === 0 ? (
              <div
                className="glass-card rounded-2xl p-12 flex flex-col items-center gap-4 text-center"
                data-ocid="history.empty_state"
              >
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center"
                  style={{ background: "oklch(0.55 0.22 280 / 0.15)" }}
                >
                  <TrendingUp
                    className="w-6 h-6"
                    style={{ color: "oklch(0.65 0.18 280)" }}
                  />
                </div>
                <h3
                  className="font-display font-semibold text-xl"
                  style={{ color: "oklch(0.85 0.02 260)" }}
                >
                  No analyses saved yet
                </h3>
                <p
                  className="max-w-sm"
                  style={{ color: "oklch(0.6 0.03 260)" }}
                >
                  Complete an analysis and save it to see your history here.
                </p>
                <Button
                  variant="outline"
                  onClick={() => setActiveTab("analyzer")}
                  className="gap-2 mt-2 border-border/60"
                >
                  <Zap className="w-4 h-4" />
                  Start Analyzing
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {historyRecords.map((record, index) => {
                  const score = Number(record.employabilityScore);
                  const scoreColor =
                    score >= 70
                      ? "#22d3a5"
                      : score >= 40
                        ? "#f0bb40"
                        : "#f05540";
                  const itemIndex = index + 1;
                  return (
                    <motion.div
                      key={record.id}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.07 }}
                      className="glass-card rounded-2xl p-6 flex flex-col gap-4"
                      data-ocid={`history.item.${itemIndex}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <h3
                            className="font-display font-semibold text-sm truncate"
                            style={{ color: "oklch(0.85 0.02 260)" }}
                          >
                            {record.jobTitle || "Untitled Position"}
                          </h3>
                          <div className="flex items-center gap-1.5 mt-1">
                            <Clock
                              className="w-3 h-3"
                              style={{ color: "oklch(0.5 0.03 260)" }}
                            />
                            <span
                              className="text-xs"
                              style={{ color: "oklch(0.5 0.03 260)" }}
                            >
                              {formatDate(record.timestamp)}
                            </span>
                          </div>
                        </div>
                        <div
                          className="flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center font-display font-bold text-lg"
                          style={{
                            background: `${scoreColor}22`,
                            color: scoreColor,
                            border: `1px solid ${scoreColor}44`,
                          }}
                        >
                          {score}
                        </div>
                      </div>

                      <Separator
                        style={{ background: "oklch(0.25 0.03 260)" }}
                      />

                      <div className="grid grid-cols-2 gap-3 text-center">
                        <div
                          className="rounded-lg p-2"
                          style={{ background: "rgba(34,211,165,0.08)" }}
                        >
                          <p
                            className="text-lg font-bold font-display"
                            style={{ color: "#22d3a5" }}
                          >
                            {record.matchedSkills.length}
                          </p>
                          <p
                            className="text-xs"
                            style={{ color: "oklch(0.55 0.03 260)" }}
                          >
                            Matched
                          </p>
                        </div>
                        <div
                          className="rounded-lg p-2"
                          style={{ background: "rgba(240,85,64,0.08)" }}
                        >
                          <p
                            className="text-lg font-bold font-display"
                            style={{ color: "#f05540" }}
                          >
                            {record.missingSkills.length}
                          </p>
                          <p
                            className="text-xs"
                            style={{ color: "oklch(0.55 0.03 260)" }}
                          >
                            Missing
                          </p>
                        </div>
                      </div>

                      {record.resumeSnippet && (
                        <p
                          className="text-xs line-clamp-2"
                          style={{ color: "oklch(0.52 0.03 260)" }}
                        >
                          {record.resumeSnippet}
                        </p>
                      )}

                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            className="gap-1.5 text-xs border-border/40 hover:border-destructive/60 hover:text-destructive mt-auto"
                            data-ocid={`history.delete_button.${itemIndex}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent
                          style={{
                            background: "oklch(0.17 0.025 260)",
                            border: "1px solid oklch(0.28 0.04 260)",
                          }}
                        >
                          <AlertDialogHeader>
                            <AlertDialogTitle
                              style={{ color: "oklch(0.93 0.01 260)" }}
                            >
                              Delete Analysis
                            </AlertDialogTitle>
                            <AlertDialogDescription
                              style={{ color: "oklch(0.6 0.03 260)" }}
                            >
                              Are you sure you want to delete this analysis?
                              This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel
                              className="border-border/60"
                              data-ocid="history.cancel_button"
                            >
                              Cancel
                            </AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => deleteMutation.mutate(record.id)}
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              data-ocid="history.confirm_button"
                            >
                              {deleteMutation.isPending ? (
                                <Loader2 className="w-4 h-4 animate-spin mr-1" />
                              ) : null}
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </motion.div>
        </main>
      )}

      {/* ── Footer ────────────────────────────────────────── */}
      <footer
        className="border-t border-border/30 mt-auto"
        style={{ background: "oklch(0.13 0.02 260)" }}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Zap
              className="w-4 h-4"
              style={{ color: "oklch(0.72 0.18 195)" }}
            />
            <span
              className="font-display font-semibold"
              style={{ color: "oklch(0.7 0.02 260)" }}
            >
              SkillBridge
            </span>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            {SDG_BADGES.map((sdg) => {
              const c = SDG_COLORS[sdg.id];
              return (
                <span
                  key={sdg.id}
                  className="text-xs px-2 py-0.5 rounded-full"
                  style={{
                    background: c.bg,
                    color: c.text,
                    border: `1px solid ${c.border}`,
                  }}
                >
                  {sdg.label}: {sdg.title}
                </span>
              );
            })}
          </div>
          <p className="text-sm" style={{ color: "oklch(0.45 0.03 260)" }}>
            &copy; {new Date().getFullYear()}. Built with ❤️ using{" "}
            <a
              href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(typeof window !== "undefined" ? window.location.hostname : "")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline"
              style={{ color: "oklch(0.65 0.12 195)" }}
            >
              caffeine.ai
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
