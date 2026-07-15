/**
 * Mock data layer for the hackathon.
 * -----------------------------------
 * Everything here is in-memory so the MCP server runs with zero setup.
 * When you're ready, replace the bodies of these three functions with
 * Prisma queries against your Postgres tables. The MCP server (index.ts)
 * calls only these three functions, so nothing else changes.
 */

export type OutageWindow = { start: string; end: string }; // "HH:MM" 24h, local MMT

type ScheduleTable = Record<string, Record<string, OutageWindow[]>>;
// scheduleByTownship[township][date] = windows

// --- Seed: a realistic day for a few Yangon townships -----------------------
const scheduleByTownship: ScheduleTable = {
  Hlaing: {
    "2026-07-18": [
      { start: "10:00", end: "13:00" },
      { start: "19:00", end: "21:00" },
    ],
  },
  Insein: {
    "2026-07-18": [
      { start: "08:00", end: "11:00" },
      { start: "16:00", end: "18:00" },
    ],
  },
  Kamayut: {
    "2026-07-18": [{ start: "13:00", end: "17:00" }],
  },
};

export function getOutageSchedule(township: string, date: string): OutageWindow[] {
  // TODO(prisma): return prisma.outageWindow.findMany({ where: { township, date } })
  const t = scheduleByTownship[township];
  if (!t) return [];
  return t[date] ?? [];
}

// --- Crowd reports ----------------------------------------------------------
export type CrowdReport = {
  township: string;
  status: "out" | "restored";
  note?: string;
  at: string; // ISO timestamp
};

const crowdReports: CrowdReport[] = [];

export function reportLiveOutage(
  township: string,
  status: "out" | "restored",
  note?: string
): CrowdReport {
  // TODO(prisma): persist to a crowd_reports table
  const report: CrowdReport = {
    township,
    status,
    note,
    at: new Date().toISOString(),
  };
  crowdReports.push(report);
  return report;
}

/**
 * Blend the official schedule with the most recent crowd report.
 * If a recent report contradicts the schedule, the crowd wins and we flag it.
 */
export function getCrowdStatus(township: string) {
  const now = new Date();
  const date = now.toISOString().slice(0, 10);
  const hhmm = now.toTimeString().slice(0, 5);

  const windows = getOutageSchedule(township, date);
  const scheduledOut = windows.some((w) => hhmm >= w.start && hhmm < w.end);

  // Most recent report for this township in the last 90 minutes.
  const recent = crowdReports
    .filter((r) => r.township === township)
    .filter((r) => now.getTime() - new Date(r.at).getTime() < 90 * 60 * 1000)
    .sort((a, b) => (a.at < b.at ? 1 : -1))[0];

  let actualOut = scheduledOut;
  let conflictsWithSchedule = false;
  let confidence: "schedule_only" | "crowd_confirmed" | "crowd_override" =
    "schedule_only";

  if (recent) {
    const crowdSaysOut = recent.status === "out";
    actualOut = crowdSaysOut;
    conflictsWithSchedule = crowdSaysOut !== scheduledOut;
    confidence = conflictsWithSchedule ? "crowd_override" : "crowd_confirmed";
  }

  return {
    township,
    checkedAt: now.toISOString(),
    scheduledOut,
    actualOut,
    conflictsWithSchedule,
    confidence,
    latestReport: recent ?? null,
    todaysWindows: windows,
  };
}
