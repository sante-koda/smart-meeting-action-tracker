export interface MockStrategyCard {
  id: string;
  tag: string;
  temporalMarker?: string;
  title: string;
  description: string;
  statusType: "active" | "pending" | "critical";
}

export interface FeatureItem {
  id: string;
  title: string;
  description: string;
}

export interface AboutContent {
  heading: string;
  paragraphs: string[];
}

export const LANDING_COPY_DECK = {
  heroHeader: "Convert Voice to Agile Tasks",
  tagline: "SMAT transforms messy meeting recordings into structured, validated backlogs. Stop scribbling notes—start shipping features with enterprise-grade precision.",
  cards: [
    {
      id: "strat-01",
      tag: "ACTIVE STRATEGY",
      temporalMarker: "Q4 FY24",
      title: "Global Logistics Architecture",
      description: "Overhauling the primary supply chain framework with AI-driven predictive modeling for European markets.",
      statusType: "active"
    },
    {
      id: "strat-02",
      tag: "ON HOLD",
      title: "M&A Audit: Project Vector",
      description: "Confidential vetting of fintech acquisition targets in the APAC region.",
      statusType: "pending"
    },
    {
      id: "strat-03",
      tag: "CRITICAL",
      title: "Cyber Resilience",
      description: "Deployment of zero-trust protocols across executive communication channels.",
      statusType: "critical"
    }
  ] as MockStrategyCard[],
  features: [
    {
      id: "feat-01",
      title: "Semantic Action Recognition",
      description: "SMAT doesn't just transcribe; it understands. Differentiates between suggestions and approvals, extracting only real commitments."
    },
    {
      id: "feat-02",
      title: "Contextual Awareness",
      description: "Each extracted task carries its conversation context. Trace any action back to the exact meeting moment it was born from."
    },
    {
      id: "feat-03",
      title: "Auto-Sync",
      description: "Extracted tasks flow directly into your Kanban board. No manual entry, no context switching, no dropped assignments."
    }
  ] as FeatureItem[],
  about: {
    heading: "The Transcription-to-Agile Pipeline",
    paragraphs: [
      "Four systematic steps from a spoken sentence to a developer's IDE. Built for clarity and developer velocity.",
      "SMAT (Smart Meeting Action Tracker) is a high-performance executive platform designed to transform meeting outcomes into measurable business results. Built for enterprise leaders who demand precision, our system bridges the gap between strategic discussion and operational execution."
    ]
  } as AboutContent
};
