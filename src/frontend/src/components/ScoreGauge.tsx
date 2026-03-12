import { motion } from "motion/react";

interface ScoreGaugeProps {
  score: number;
}

function getScoreColor(score: number): string {
  if (score >= 70) return "#22d3a5";
  if (score >= 40) return "#f0bb40";
  return "#f05540";
}

function getScoreLabel(score: number): string {
  if (score >= 70) return "Strong Match";
  if (score >= 40) return "Moderate Match";
  return "Weak Match";
}

export function ScoreGauge({ score }: ScoreGaugeProps) {
  const radius = 80;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;
  const color = getScoreColor(score);
  const label = getScoreLabel(score);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative" style={{ width: 200, height: 200 }}>
        <svg
          width="200"
          height="200"
          viewBox="0 0 200 200"
          className="absolute inset-0"
          style={{ transform: "rotate(-90deg)" }}
          aria-hidden="true"
        >
          <circle
            cx="100"
            cy="100"
            r={radius}
            fill="none"
            stroke="oklch(0.25 0.03 260)"
            strokeWidth="16"
          />
          <motion.circle
            cx="100"
            cy="100"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="16"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 1.4, ease: [0.4, 0, 0.2, 1] }}
            style={{ filter: `drop-shadow(0 0 12px ${color}88)` }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.span
            className="font-display font-bold text-5xl leading-none"
            style={{ color }}
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5, duration: 0.4 }}
            aria-label={`Employability score: ${score} out of 100`}
          >
            {score}
          </motion.span>
          <span className="text-muted-foreground text-sm font-sans mt-1">
            / 100
          </span>
        </div>
      </div>
      <motion.div
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
        className="px-4 py-1.5 rounded-full text-sm font-semibold"
        style={{
          backgroundColor: `${color}22`,
          color,
          border: `1px solid ${color}44`,
        }}
      >
        {label}
      </motion.div>
    </div>
  );
}
