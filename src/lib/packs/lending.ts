/**
 * Display labels for the lending pack (PRODUCT_BRIEF.md section 7).
 *
 * This is a stub, not the pack system described in section 4 — there is no
 * YAML loader yet, and the engine still only knows about this one pack.
 * Moving this fully into config is M5's job; for now it just keeps area and
 * metric display names out of the page markup.
 */

export const AREA_ORDER = [
  "sales",
  "finance",
  "customer_experience",
  "social_media",
  "risk_acceptance",
  "portfolio_strength",
] as const;

export const AREA_LABELS: Record<string, string> = {
  sales: "Sales",
  finance: "Finance",
  customer_experience: "Customer experience",
  social_media: "Social media",
  risk_acceptance: "Risk acceptance",
  portfolio_strength: "Portfolio strength",
};

/** Which feed tab backs each area's monthly trends, and which columns to expect in it. */
export const AREA_FEED_TABS: Record<(typeof AREA_ORDER)[number], { feedTab: string; metrics: readonly string[] }> = {
  sales: { feedTab: "sales", metrics: ["disbursements", "conversion_rate", "new_customers"] },
  finance: { feedTab: "finance", metrics: ["revenue", "cost_to_income_ratio", "liquidity_buffer"] },
  customer_experience: { feedTab: "cx", metrics: ["customer_satisfaction", "nps", "complaint_resolution_time"] },
  social_media: { feedTab: "social", metrics: ["engagement_rate", "leads_from_social", "positive_sentiment"] },
  risk_acceptance: { feedTab: "risk", metrics: ["criteria_pass_rate", "policy_override_rate", "incomplete_kyc_rate"] },
  portfolio_strength: { feedTab: "portfolio", metrics: ["par30", "npl_ratio", "collection_efficiency"] },
};

export const METRIC_LABELS: Record<string, string> = {
  disbursements: "Disbursements",
  conversion_rate: "Application-to-disbursement conversion",
  new_customers: "New customers",
  revenue: "Revenue",
  cost_to_income_ratio: "Cost-to-income ratio",
  liquidity_buffer: "Liquidity buffer",
  customer_satisfaction: "Customer satisfaction",
  nps: "Net promoter score",
  complaint_resolution_time: "Complaint resolution time",
  engagement_rate: "Engagement rate",
  leads_from_social: "Leads from social",
  positive_sentiment: "Positive sentiment",
  criteria_pass_rate: "Applications meeting all criteria",
  policy_override_rate: "Policy override rate",
  incomplete_kyc_rate: "Approved files with incomplete KYC",
  par30: "PAR30",
  npl_ratio: "NPL ratio",
  collection_efficiency: "Collection efficiency",
};
