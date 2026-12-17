import "server-only";

import {
  TOURNAMENT_CONFIG,
  SPORTS_CONFIG,
  CAMPUSES_CONFIG,
  TOURNAMENT_DAYS,
} from "@/config/tournament";
import { CONTACTS_CONFIG } from "@/config/contacts";
import {
  GENERAL_RULES,
  ELIGIBILITY_REQUIREMENTS,
  TRANSIT_HUBS,
  PACKING_LIST,
  ACCOMMODATION_TEXT,
  MEAL_TIMINGS,
  PICKUP_TEXT,
  WEATHER_TEXT,
} from "@/config/site-content";
import { getSiteSettingsAction } from "@/app/actions/settings";
import { getMatchesAction } from "@/app/actions/tournament";
import type { Match } from "@/types/tournament";

/**
 * One retrievable unit of knowledge for the FAQ chatbot.
 * `source` is the page a user can open to read more (shown as a citation).
 */
export interface KnowledgeDoc {
  id: string;
  title: string;
  text: string;
  source: string;
}

const IST: Intl.DateTimeFormatOptions = {
  timeZone: "Asia/Kolkata",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
};

function sportName(id: string): string {
  return SPORTS_CONFIG.find((s) => s.id === id)?.name ?? id;
}

function matchDoc(m: Match): KnowledgeDoc {
  const when = m.scheduledAt ? new Date(m.scheduledAt).toLocaleString("en-IN", IST) : "time TBA";
  const sides =
    m.playerAName && m.playerBName
      ? `${m.playerAName} (${m.teamAName}) vs ${m.playerBName} (${m.teamBName})`
      : `${m.teamAName} vs ${m.teamBName}`;
  const category = m.category === "women" ? "Women" : "Men";

  const parts = [
    `Match ${m.matchNo}: ${sportName(m.sportId)} ${category}, ${m.round} round.`,
    `${sides}.`,
    `Scheduled ${when} at ${m.venue || "venue TBA"}.`,
    `Status: ${m.status}.`,
  ];
  if (m.winnerName) parts.push(`Winner: ${m.winnerName}.`);
  if (m.resultText) parts.push(`Result: ${m.resultText}.`);
  if (m.isWalkover) parts.push("Decided by walkover.");
  if (m.motmPlayerName) {
    parts.push(
      `Man of the Match: ${m.motmPlayerName}${m.motmCampus ? ` (${m.motmCampus})` : ""}.`
    );
  }

  return {
    id: `match-${m.id}`,
    title: `${sportName(m.sportId)} ${category} – Match ${m.matchNo} (${m.round})`,
    text: parts.join(" "),
    source: `/sports/${m.sportId}`,
  };
}

/**
 * Builds the chatbot's knowledge base from the same data the public pages show:
 * static config, admin-editable settings (FAQs, venue, reporting time) and the
 * live match list. Only public information goes in here.
 */
export async function buildKnowledgeBase(): Promise<KnowledgeDoc[]> {
  const docs: KnowledgeDoc[] = [];
  const settings = await getSiteSettingsAction();

  docs.push({
    id: "event-overview",
    title: "Championship overview",
    text:
      `${TOURNAMENT_CONFIG.fullName} is organised by ${TOURNAMENT_CONFIG.organizedBy} and hosted at ` +
      `${TOURNAMENT_CONFIG.hostCampus}. Dates: ${TOURNAMENT_CONFIG.dates} ` +
      `(${TOURNAMENT_CONFIG.stats.days} days). ${TOURNAMENT_CONFIG.stats.campuses} campuses compete in ` +
      `${TOURNAMENT_CONFIG.stats.sports} sports across ${TOURNAMENT_CONFIG.stats.categories} categories. ` +
      `Instagram: ${TOURNAMENT_CONFIG.instagramHandle}.`,
    source: "/home",
  });

  docs.push({
    id: "reporting",
    title: "Reporting time and venue",
    text: `Teams must report on ${settings.reporting}. Venue address: ${settings.venue.replace(/\n/g, " ")}`,
    source: "/travel",
  });

  docs.push({
    id: "schedule-days",
    title: "Tournament days",
    text:
      "Tournament days: " +
      TOURNAMENT_DAYS.map((d) => `${d.label} is ${d.display}`).join("; ") +
      ". Day 1 has the Opening Ceremony and league rounds; Day 5 has the Finals and Closing Ceremony.",
    source: "/home",
  });

  docs.push({
    id: "sports",
    title: "Sports and categories",
    text: SPORTS_CONFIG.map((s) => {
      const cats = [s.hasMen && "Men", s.hasWomen && "Women"].filter(Boolean).join(" and ");
      return `${s.name} (${cats}): ${s.description}`;
    }).join(" "),
    source: "/home#sports",
  });

  docs.push({
    id: "campuses",
    title: "Participating campuses",
    text:
      "Participating campuses: " +
      CAMPUSES_CONFIG.map(
        (c) => `${c.name} (${c.shortCode}, ${c.city}, ${c.state}${c.isHost ? ", host campus" : ""})`
      ).join("; ") +
      ".",
    source: "/campuses",
  });

  docs.push({
    id: "contacts",
    title: "Organising committee contacts",
    text:
      "Organising committee contacts: " +
      CONTACTS_CONFIG.map((c) => `${c.name}, ${c.role}${c.phone ? `, phone ${c.phone}` : ""}`).join("; ") +
      ".",
    source: "/contact",
  });

  docs.push({
    id: "eligibility",
    title: "Player eligibility and documents",
    text: "Eligibility requirements: " + ELIGIBILITY_REQUIREMENTS.join(" "),
    source: "/rules",
  });

  GENERAL_RULES.forEach((rule, i) => {
    docs.push({ id: `rule-${i + 1}`, title: `Rule ${rule.title}`, text: rule.text, source: "/rules" });
  });

  docs.push({
    id: "pickup",
    title: "Travel pick-up",
    text:
      PICKUP_TEXT +
      " Nearest transit hubs and approximate distance to campus: " +
      TRANSIT_HUBS.map((h) => `${h.name} (${h.type}, ${h.dist})`).join("; ") +
      ".",
    source: "/travel",
  });

  docs.push({ id: "accommodation", title: "Accommodation", text: ACCOMMODATION_TEXT, source: "/travel" });

  docs.push({
    id: "meals",
    title: "Food and meal timings",
    text:
      "Vegetarian meals are served daily in the dining hall. " +
      MEAL_TIMINGS.map((m) => `${m.label}: ${m.time}`).join("; ") +
      ".",
    source: "/travel",
  });

  docs.push({ id: "weather", title: "Weather in Shirpur", text: WEATHER_TEXT, source: "/travel" });

  docs.push({
    id: "packing",
    title: "What to carry",
    text: "Participant checklist: " + PACKING_LIST.join("; ") + ".",
    source: "/travel",
  });

  (Array.isArray(settings.faqs) ? settings.faqs : []).forEach((faq, i) => {
    docs.push({
      id: `faq-${i + 1}`,
      title: `FAQ: ${faq.question}`,
      text: `${faq.question} ${faq.answer}`,
      source: "/rules#faq",
    });
  });

  // Matches come from Supabase; if the database is unreachable the bot still
  // answers everything above.
  try {
    const matches = await getMatchesAction();
    matches.filter((m) => !m.isDemo).forEach((m) => docs.push(matchDoc(m)));
  } catch (err) {
    console.error("[chatbot] Could not load matches for knowledge base:", err);
  }

  return docs;
}
