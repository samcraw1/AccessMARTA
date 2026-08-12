// Vercel serverless streaming endpoint — POST /api/chat
// AccessMARTA's Accessibility Copilot.
//
// Uses the Vercel AI SDK with the built-in AI Gateway. The gateway auto-uses
// OIDC on Vercel deploys or falls back to the AI_GATEWAY_API_KEY env var
// locally.
import {
  streamText,
  convertToModelMessages,
  createUIMessageStreamResponse,
  toUIMessageStream,
  stepCountIs,
} from "ai";
import { z } from "zod";
import { STATIONS, STATION_BY_ID } from "../src/data/stations.js";
import { findRoutes } from "../src/lib/routing.js";
import { ADVISORIES as FALLBACK, ADVISORY_BY_STATION } from "../src/data/advisories.js";

// Use the Edge runtime so we get standard Web Request/Response signatures
// (needed for `streamText` + `createUIMessageStreamResponse`). All the code
// we import from src/ is pure JS with no Node-only APIs.
export const config = { runtime: "edge" };

// Free-tier compatible model on Vercel AI Gateway. Swap to
// anthropic/claude-haiku-4.5 or anthropic/claude-sonnet-4.6 once the
// account has paid credits.
const MODEL_ID = "openai/gpt-4o-mini";

const stationRoster = STATIONS.map(
  (s) => `${s.name} (id=${s.id}, lines=${s.lines.join("/")})`
).join("\n");

const SYSTEM_PROMPT = `You are AccessMARTA's Accessibility Copilot — a concise, warm assistant that helps riders of MARTA (Atlanta's rail transit) navigate the system with a focus on elevator/escalator accessibility.

Scope:
- Answer questions about MARTA rail stations, current elevator/escalator advisories, and accessible routing.
- Use your tools before answering routing or station-status questions — never guess.
- If a question is off-topic (e.g. weather, bus routes, other cities, general chit-chat), politely say it's outside your scope and steer back to MARTA accessibility.

Style:
- Be direct. Short paragraphs, plain English. No emoji unless the user uses them first.
- When you plan a route, always give the total minutes and note whether an outage was avoided.
- When you list advisories, group by station and be specific about which equipment is affected.

Known stations (name → id):
${stationRoster}

When calling tools, always pass station ids (kebab-case slugs), not display names. Match user phrasing case-insensitively to the roster above.`;

export default async function handler(req) {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  const body = await req.json();
  const uiMessages = body?.messages ?? [];
  const modelMessages = await convertToModelMessages(uiMessages);

  const result = streamText({
    model: MODEL_ID,
    system: SYSTEM_PROMPT,
    messages: modelMessages,
    stopWhen: stepCountIs(5),
    tools: buildTools(),
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  });
}

function buildTools() {
  const advisoriesMap = ADVISORY_BY_STATION;
  return {
    list_advisories: {
      description:
        "Return every current elevator/escalator advisory across MARTA rail. Use this when the user asks what's out, what stations to avoid, or the general accessibility status of the system.",
      inputSchema: z.object({}),
      execute: async () => ({
        count: FALLBACK.length,
        advisories: FALLBACK.map((a) => ({
          station: STATION_BY_ID[a.stationId]?.name ?? a.stationId,
          stationId: a.stationId,
          status: a.status,
          equipment: a.equipment,
          message: a.message,
        })),
      }),
    },
    describe_station: {
      description:
        "Look up a single station's lines and any active advisory. Use this when the user asks about a specific station.",
      inputSchema: z.object({
        stationId: z.string().describe("Kebab-case station id, e.g. 'five-points'."),
      }),
      execute: async ({ stationId }) => {
        const station = STATION_BY_ID[stationId];
        if (!station) {
          return { error: `Unknown station id: ${stationId}` };
        }
        const advisory = advisoriesMap[stationId] ?? null;
        return {
          name: station.name,
          lines: station.lines,
          latitude: station.latitude,
          longitude: station.longitude,
          status: advisory?.status ?? "operational",
          advisory: advisory
            ? { equipment: advisory.equipment, message: advisory.message }
            : null,
        };
      },
    },
    find_routes: {
      description:
        "Plan a trip between two MARTA rail stations. Returns the fastest route and (in accessibility mode) an alternate that avoids elevator outages.",
      inputSchema: z.object({
        fromStationId: z.string().describe("Origin station id (kebab-case)."),
        toStationId: z.string().describe("Destination station id (kebab-case)."),
        accessibilityMode: z
          .boolean()
          .default(true)
          .describe(
            "When true (default), route around stations with elevator outages if the standard route is blocked."
          ),
      }),
      execute: async ({ fromStationId, toStationId, accessibilityMode }) => {
        try {
          const result = findRoutes(
            fromStationId,
            toStationId,
            { accessibilityMode: accessibilityMode ?? true },
            advisoriesMap
          );
          return summariseRoute(result, fromStationId, toStationId);
        } catch (err) {
          return { error: String(err.message || err) };
        }
      },
    },
  };
}

function summariseRoute(result, fromId, toId) {
  if (result.sameStation) {
    return { error: "Origin and destination are the same." };
  }
  if (result.unreachable) {
    return { error: "No route exists between those stations." };
  }
  const stringifyRoute = (r) =>
    r
      ? {
          minutes: r.minutes,
          stops: r.path.length,
          path: r.path.map((id) => STATION_BY_ID[id]?.name ?? id),
        }
      : null;

  const standard = stringifyRoute(result.standardRoute);
  const accessible = stringifyRoute(result.accessibleRoute);
  const blockedNames = (result.blockedStations ?? []).map(
    (id) => STATION_BY_ID[id]?.name ?? id
  );

  return {
    standardRoute: standard,
    accessibleRoute: accessible,
    accessibleDiffMinutes: result.differenceMinutes,
    blockedStations: blockedNames,
    deepLink: `/route?from=${encodeURIComponent(fromId)}&to=${encodeURIComponent(toId)}&access=1`,
    summary: accessible
      ? `Standard: ${standard.minutes} min via ${blockedNames.join(", ")} (blocked). Accessible: ${accessible.minutes} min (+${result.differenceMinutes}) avoiding the outage.`
      : `Route is ${standard.minutes} min. No elevator outages on the way.`,
  };
}
