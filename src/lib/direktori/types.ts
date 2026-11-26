// Types for the v7.1 Malaysia Insurance & Takaful dataset, copied verbatim from the kit's types/insurance.ts
// (generated 2026-11-26). Do not edit the interfaces below by hand: re-copy them when the kit changes. The fields the
// importer adds or drops (slugs, cleaned documents, index policy) are typed in ./data.ts.


export type LicenseType =
  | "General Insurance"
  | "Life Insurance"
  | "Family Takaful"
  | "General Takaful";

export type InsuranceType = "Conventional" | "Takaful";

export type Category =
  | "Business & Commercial"
  | "Savings & Investment"
  | "Medical & Health"
  | "Life"
  | "Personal Accident"
  | "Motor"
  | "Home & Property"
  | "Critical Illness"
  | "Travel"
  | "Microinsurance / Perlindungan Tenang"
  | "Specialty & Lifestyle";

export type Segment = "Personal" | "Business" | "Group / Employee Benefits";

export type PlanType =
  | "Base Plan"
  | "Rider / Add-On"
  | "Microinsurance / Perlindungan Tenang"
  | "Bundle / Package";

export type DistributionChannel =
  | "Agent / Branch"
  | "Online / Direct"
  | "Corporate / Agent / Broker"
  | "Bancassurance / Bancatakaful"
  | "EPF i-Lindung";

export type LhdnTaxReliefCategory =
  | "Education & Medical (up to RM4,000)"
  | "Life Insurance / Family Takaful (up to RM3,000)"
  | "Deferred Annuity / PRS (up to RM3,000)"
  | "Not Applicable";

export type DomainSpecTable =
  | "medical_health_specs"
  | "motor_specs"
  | "life_ci_investment_specs"
  | "travel_home_pa_specs"
  | "business_commercial_specs"
  | "micro_specialty_specs";

export interface Insurer {
  company_group: string;
  company_legal_name: string;
  ssm_registration_no: string;
  ssm_reg_no_12digit: string;
  license_type: LicenseType;
  msic_code: "65111" | "65112" | "65121" | "65122";
  insurance_type: InsuranceType;
  industry_association: string;
  fmos_member: boolean;
  parent_group_country: string;
  customer_service_phone: string;
  roadside_or_claims_hotline: string;
  customer_service_email: string;
  headquarters_city: string;
  headquarters_address: string;
  claims_portal_url: string;
  panel_hospital_url: string;
  panel_workshop_url: string;
  fund_prices_url: string;
  products_scraped: number;
  ilp_funds_count: number;
  base_url?: string;
  status?: string;
}

export interface Product {
  product_id: string;
  country_code: "MY";
  currency: "MYR";
  company_group: string;
  sub_brand: string;
  company_legal_name: string;
  ssm_registration_no: string;
  ssm_reg_no_12digit: string;
  license_type: LicenseType;
  msic_code: "65111" | "65112" | "65121" | "65122";
  insurance_type: InsuranceType;
  bnm_regulatory_act: "FSA 2013" | "IFSA 2013";
  shariah_compliant: boolean;
  shariah_concepts: string[];
  pidm_tips_member: boolean;
  pidm_tips_limit_summary: string;
  product_name: string;
  category: Category;
  subcategory: string;
  segment: Segment;
  plan_type: PlanType;
  distribution_channel: DistributionChannel;
  buy_online_available: boolean;
  buy_online_url: string;
  entry_age: string;
  entry_age_min_years: number | null;
  entry_age_max_years: number | null;
  coverage_term: string;
  renewable_up_to_age: number | null;
  guaranteed_renewable: boolean;
  sum_assured_or_limit: string;
  sum_assured_max_rm: number | null;
  premium_or_contribution_from: string;
  indicative_premium_rm: number | null;
  indicative_premium_frequency: string | null;
  waiting_period: string;
  waiting_period_min_days: number | null;
  free_look_period: string;
  free_look_days: number | null;
  grace_period: string;
  grace_period_days: number | null;
  is_cash_before_cover: boolean;
  claim_notification_days: number | null;
  deductible_or_excess: string;
  commission_rate_max_pct: number | null;
  wakalah_fee_max_pct: number | null;
  sst_applicable: boolean;
  stamp_duty_rm: number | null;
  surplus_sharing_applicable: boolean;
  lhdn_tax_relief_category: LhdnTaxReliefCategory;
  lhdn_tax_relief_max_rm: 0 | 3000 | 4000;
  nomination_eligibility:
    | "Hibah / Conditional Hibah (IFSA 2013 Sch. 10)"
    | "Trust / Statutory Nomination (FSA 2013 Sch. 10)"
    | "Not Applicable";
  fees_and_charges: string;
  cancellation_terms: string;
  key_risks_covered: string[];
  major_exclusions: string[];
  perlindungan_tenang: boolean;
  epf_ilindung_eligible: boolean;
  pidm_protected_mentioned: boolean;
  short_description: string;
  pds_product_summary: string;
  key_benefits: string[];
  product_image_url: string;
  local_image_path: string;
  image_width: number;
  image_height: number;
  image_format: string;
  image_is_product_specific: boolean;
  company_logo_path: string;
  pds_parsed: boolean;
  pds_is_bnm_template: boolean;
  pds_source_url: string;
  pds_page_count: number;
  latest_document_date: string;
  document_languages: string[];
  total_pdf_pages: number;
  has_schedule_of_benefits: boolean;
  domain_spec_table: DomainSpecTable;
  pds_urls: string[];
  local_pds_paths: string[];
  brochure_urls: string[];
  local_brochure_paths: string[];
  policy_wording_urls: string[];
  local_policy_wording_paths: string[];
  other_doc_urls: string[];
  local_other_doc_paths: string[];
  document_count: number;
  local_document_count: number;
  data_quality_score: number;
  product_url: string;
  source_website: string;
  scraped_at: string;
}

export interface MedicalHealthSpec {
  product_id: string;
  company_group: string;
  product_name: string;
  insurance_type: InsuranceType;
  annual_limit_max_rm: number | null;
  annual_limit_unlimited: boolean;
  lifetime_limit_unlimited: boolean;
  lifetime_limit_rm: number | null;
  room_and_board_min_rm: number | null;
  room_and_board_max_rm: number | null;
  hospital_cash_daily_rm: number | null;
  has_deductible_option: boolean;
  deductible_options_rm: number[];
  has_copayment_option: boolean;
  copayment_pct: number | null;
  pre_hosp_days: number | null;
  post_hosp_days: number | null;
  cashless_admission: boolean;
  guaranteed_renewable: boolean;
  renewable_up_to_age: number | null;
  outpatient_cancer: boolean;
  outpatient_dialysis: boolean;
  maternity_cover: boolean;
  mental_health_cover: boolean;
  organ_transplant: boolean;
  overseas_emergency: boolean;
  no_claims_booster: boolean;
  waiting_period_general_days: number | null;
  waiting_period_specific_days: number | null;
  plan_tier_count: number;
}

export interface MotorSpec {
  product_id: string;
  company_group: string;
  product_name: string;
  insurance_type: InsuranceType;
  vehicle_type: string;
  cover_types: string[];
  agreed_value_available: boolean;
  ncd_max_pct: number | null;
  compulsory_excess_rm: number | null;
  free_towing_km: number | null;
  unlimited_towing: boolean;
  special_perils_flood: boolean;
  windscreen_cover: boolean;
  ehailing_cover: boolean;
  all_drivers_cover: boolean;
  ev_hybrid_cover: boolean;
  key_care_cover: boolean;
  betterment_waiver: boolean;
  workshop_warranty_months: number | null;
}

export interface LifeCiInvestmentSpec {
  product_id: string;
  company_group: string;
  product_name: string;
  category: Category;
  insurance_type: InsuranceType;
  product_structure: string;
  ci_conditions_count: number | null;
  covers_early_stage_ci: boolean;
  covers_intermediate_ci: boolean;
  multi_claim_ci: boolean;
  covers_juvenile_or_gender_ci: boolean;
  tpd_covered: boolean;
  accidental_death_multiplier_pct: number | null;
  maturity_age: number | null;
  payment_terms: string[];
  has_cash_payout_or_dividend: boolean;
  no_medical_checkup_gio: boolean;
  epf_ilindung_eligible: boolean;
}

export interface TravelHomePaSpec {
  product_id: string;
  company_group: string;
  product_name: string;
  category: Category;
  insurance_type: InsuranceType;
  travel_trip_types: string[];
  travel_geo_scope: string;
  travel_schengen_compliant: boolean;
  travel_medical_max_rm: number | null;
  travel_evacuation_unlimited: boolean;
  travel_trip_cancellation: boolean;
  travel_flight_delay: boolean;
  travel_baggage_cover: boolean;
  travel_adventurous_sports: boolean;
  travel_covid19_cover: boolean;
  home_cover_types: string[];
  home_flood_covered: boolean;
  home_burst_pipe_covered: boolean;
  home_theft_burglary_covered: boolean;
  home_alt_accommodation: boolean;
  home_landlord_cover: boolean;
  pa_death_disablement_max_rm: number | null;
  pa_medical_reimbursement_max_rm: number | null;
  pa_weekly_indemnity: boolean;
  pa_snatch_theft_or_atm: boolean;
  pa_dengue_or_zika_cover: boolean;
  pa_hospital_income_per_day_rm: number | null;
}

export interface IlpFund {
  fund_id: string;
  company_group: string;
  company_legal_name: string;
  ssm_reg_no_12digit: string;
  license_type: "Life Insurance" | "Family Takaful";
  fund_name: string;
  shariah_compliant: boolean;
  asset_class: string;
  risk_profile: string;
  currency: string;
  nav_price_rm: number | null;
  nav_as_of_date: string;
  fund_management_fee_pct: number | null;
  investment_objective: string;
  fact_sheet_url: string;
  source_url: string;
}

export interface PlanTier {
  tier_id: string;
  product_id: string;
  company_group: string;
  product_name: string;
  category: Category;
  insurance_type: InsuranceType;
  tier_name: string;
  room_and_board_rm: number | null;
  annual_limit_rm: number | null;
  lifetime_limit_text: string;
  sum_insured_or_death_rm: number | null;
  medical_expenses_rm: number | null;
  annual_premium_rm: number | null;
  deductible_rm: number | null;
  source_pdf: string;
}

export interface DocumentRecord {
  doc_id: string;
  rel_path: string;
  company_slug: string;
  doc_type: "pds" | "brochures" | "policy_wordings" | "other_docs";
  filename: string;
  file_size_bytes: number;
  sha256: string;
  page_count: number;
  pages_extracted: number;
  language: string;
  is_bnm_pds: boolean;
  has_schedule_of_benefits: boolean;
  document_date: string;
  pdf_title: string;
  source_url: string;
  linked_product_count: number;
}

export interface BusinessCommercialSpec {
  product_id: string;
  company_group: string;
  product_name: string;
  insurance_type: InsuranceType;
  business_line: string;
  target_business_size: string;
  territorial_scope: string;
  max_limit_of_indemnity_rm: number | null;
  has_60day_premium_warranty: boolean;
  property_fire_covered: boolean;
  business_interruption_covered: boolean;
  public_liability_covered: boolean;
  product_liability_covered: boolean;
  employers_liability_covered: boolean;
  professional_indemnity_covered: boolean;
  directors_officers_covered: boolean;
  cyber_risk_covered: boolean;
  marine_cargo_covered: boolean;
  engineering_machinery_covered: boolean;
  employee_group_benefits_covered: boolean;
  fidelity_crime_or_money_covered: boolean;
  foreign_worker_scheme: boolean;
}

export interface MicroSpecialtySpec {
  product_id: string;
  company_group: string;
  product_name: string;
  category: Category;
  insurance_type: InsuranceType;
  specialty_type: string;
  is_perlindungan_tenang: boolean;
  is_b40_or_govt_scheme: boolean;
  indicative_premium_rm: number | null;
  max_benefit_rm: number | null;
  covers_accidental_death: boolean;
  covers_hospital_cash: boolean;
  covers_third_party_liability: boolean;
  covers_golf_or_pet_or_maid: boolean;
}

export interface MalaysiaInsuranceDatasetV71 {
  metadata: Record<string, unknown>;
  insurers: Insurer[];
  products: Product[];
  medical_health_specs: MedicalHealthSpec[];
  motor_specs: MotorSpec[];
  life_ci_investment_specs: LifeCiInvestmentSpec[];
  travel_home_pa_specs: TravelHomePaSpec[];
  business_commercial_specs: BusinessCommercialSpec[];
  micro_specialty_specs: MicroSpecialtySpec[];
  ilp_funds: IlpFund[];
  plan_tiers: PlanTier[];
  documents: DocumentRecord[];
}
