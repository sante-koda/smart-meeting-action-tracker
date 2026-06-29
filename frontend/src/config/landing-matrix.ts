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
  heroHeader: "Smart Meeting Action Tracker",
  tagline: "High-Performance Executive Insight",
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
      title: "AI-Driven Insights",
      description: "Leverage machine learning models to surface actionable intelligence from your meeting data automatically."
    },
    {
      id: "feat-02",
      title: "Executive Dashboard",
      description: "Real-time visibility into strategic initiatives with customizable KPIs and performance metrics."
    },
    {
      id: "feat-03",
      title: "Secure Collaboration",
      description: "End-to-end encrypted communication channels with granular access controls for sensitive projects."
    }
  ] as FeatureItem[],
  about: {
    heading: "About SMAT",
    paragraphs: [
      "SMAT (Smart Meeting Action Tracker) is a high-performance executive platform designed to transform meeting outcomes into measurable business results. Built for enterprise leaders who demand precision, our system bridges the gap between strategic discussion and operational execution.",
      "Founded on the principle that every meeting should produce clear, accountable action items, SMAT provides a unified command center for tracking initiatives across global teams. Our platform integrates seamlessly into existing workflows, ensuring that strategic momentum is never lost in translation."
    ]
  } as AboutContent
};
