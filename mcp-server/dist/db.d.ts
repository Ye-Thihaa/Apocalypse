/**
 * Mock data layer for the hackathon.
 * -----------------------------------
 * Everything here is in-memory so the MCP server runs with zero setup.
 * When you're ready, replace the bodies of these three functions with
 * Prisma queries against your Postgres tables. The MCP server (index.ts)
 * calls only these three functions, so nothing else changes.
 */
export type OutageWindow = {
    start: string;
    end: string;
};
export declare function getOutageSchedule(township: string, date: string): OutageWindow[];
export type CrowdReport = {
    township: string;
    status: "out" | "restored";
    note?: string;
    at: string;
};
export declare function reportLiveOutage(township: string, status: "out" | "restored", note?: string): CrowdReport;
/**
 * Blend the official schedule with the most recent crowd report.
 * If a recent report contradicts the schedule, the crowd wins and we flag it.
 */
export declare function getCrowdStatus(township: string): {
    township: string;
    checkedAt: string;
    scheduledOut: boolean;
    actualOut: boolean;
    conflictsWithSchedule: boolean;
    confidence: "schedule_only" | "crowd_confirmed" | "crowd_override";
    latestReport: CrowdReport;
    todaysWindows: OutageWindow[];
};
