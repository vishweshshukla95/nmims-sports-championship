// Static content shared by the public pages (Rules, Travel) and the FAQ chatbot's
// knowledge base. Edit text here and both the page and the chatbot pick it up.

// Default FAQs, shown until an admin saves their own list in Settings.
export interface FAQItem {
  question: string;
  answer: string;
}

export const CHAMPIONSHIP_FAQS: FAQItem[] = [
  {
    question: "When should teams report?",
    answer:
      "On 26th October 2026 by 12:00 Noon at Mukesh Patel Technology Park – Shirpur Campus. Team managers and players must complete registration and accreditation upon arrival.",
  },
  {
    question: "When is the championship?",
    answer:
      "27th – 31st October 2026. Day 1 is 27 Oct (Opening Ceremony and League rounds) and Day 5 is 31 Oct (Finals and Closing Ceremony).",
  },
  {
    question: "Is travel pick-up available?",
    answer:
      "Yes. Pick-up is arranged from all the nearest railway stations and airports, including Indore International Airport, Nardana, Sindkheda, Dhule, Jalgaon, Bhusawal and Manmad railway stations, and Shirpur Bus Stand. Teams should share their arrival details with the Organising Committee in advance.",
  },
  {
    question: "Where will participants stay?",
    answer:
      "Accommodation (sharing basis, with bedding) is provided at MPTP Shirpur Campus and MRP School.",
  },
  {
    question: "What food is provided?",
    answer:
      "Nutritious vegetarian meals are provided for all participants: Breakfast 7:00–9:30 AM, Lunch 12:00–2:00 PM, Dinner 8:00–10:00 PM. The campus canteen is also open from 4:00–7:00 PM.",
  },
  {
    question: "What documents are needed?",
    answer:
      "See Eligibility: fee proof (annual or semester), previous year's or semester's mark sheet, signed photo ID from the competent authority, and one typed, signed Eligibility Proforma submitted on arrival without overwriting.",
  },
  {
    question: "What should I carry?",
    answer:
      "Your college ID, eligibility documents, official playing kit, personal medication, and light cotton clothes plus a light layer for cooler evenings.",
  },
  {
    question: "Who do I contact?",
    answer:
      "Contact Tushar Jain, Sports Incharge (+91 95886 75238), or Sports Council members Aryan Pawar (+91 91569 88019) and Mehi Manswa (+91 93249 79109).",
  },
];

export interface RuleItem {
  title: string;
  text: string;
}

export const GENERAL_RULES: RuleItem[] = [
  {
    title: "1. Official Entry Channel",
    text: "Entries must be routed through the proper designated channel, duly certified by the Sports Officer or Campus In-charge.",
  },
  {
    title: "2. Federation & AIU Governance",
    text: "All matches shall strictly follow the latest rules, bylaws, and technical regulations of the respective International Sports Federations and the Association of Indian Universities (AIU).",
  },
  {
    title: "3. Finality of Organising Committee Decisions",
    text: "The Organising Committee's decision on all administrative, procedural, and on-field sporting matters shall be final and binding.",
  },
  {
    title: "4. Schedule & Venue Alterations",
    text: "The Organising Secretary reserves the right to alter or adjust the tournament venue, court allocations, fixtures, or match timings should exigencies arise.",
  },
  {
    title: "5. Punctual Reporting",
    text: "Every participating team must report at the designated venue in official playing kit at least 30 minutes prior to the scheduled start of the match.",
  },
  {
    title: "6. Sportsmanship & Collegiate Discipline",
    text: "Exemplary discipline, mutual respect, and high standards of sportsmanship are expected from all student-athletes, coaches, and managers both on and off the field.",
  },
  {
    title: "7. Zero Tolerance Policy",
    text: "Alcohol, smoking, tobacco, e-cigarettes, and banned psychotropic/performance-enhancing substances are strictly prohibited across all campus premises. Any breach warrants immediate disqualification and disciplinary referral.",
  },
  {
    title: "8. Medical & First Aid Provision",
    text: "Qualified medical staff, first aid, and ambulance emergency facilities are stationed at the central sports complex throughout the tournament.",
  },
  {
    title: "9. Official Protest Procedure",
    text: "All formal objections or protests must be lodged in writing as per established AIU protocols within the specified protest window following the conclusion of the match.",
  },
  {
    title: "10. Residual Jurisdiction",
    text: "Any point or contingency not explicitly covered in these regulations shall be referred to the Chairman of the Organising Committee, whose ruling shall be conclusive.",
  },
];

export const ELIGIBILITY_REQUIREMENTS: string[] = [
  "Proof of annual or current semester fee payment, accompanied by previous year's or semester's certified mark sheet.",
  "Official University / College Photo Identity Card signed by the competent campus authority.",
  "Each participating contingent must be officially accompanied by a Manager or Coach as mandated by AIU norms.",
  "One typed, signed, and stamped Eligibility Proforma must be submitted on arrival at the registration desk.",
  "Strict rule: No overwriting or manual tampering is permitted on the submitted Eligibility Proforma.",
];

export type TransitType = "flight" | "train" | "bus" | "train/bus";

export interface TransitHub {
  name: string;
  type: TransitType;
  dist: string;
}

export const TRANSIT_HUBS: TransitHub[] = [
  { name: "Indore International Airport", type: "flight", dist: "~200 km" },
  { name: "Nardana Railway Station", type: "train", dist: "~15 km" },
  { name: "Sindkheda Railway Station", type: "train", dist: "~15 km" },
  { name: "Shirpur Bus Stand", type: "bus", dist: "~8 km" },
  { name: "Dhule", type: "train/bus", dist: "~45 km" },
  { name: "Jalgaon", type: "train/bus", dist: "~90 km" },
  { name: "Bhusawal", type: "train/bus", dist: "~120 km" },
  { name: "Manmad", type: "train/bus", dist: "~180 km" },
  { name: "Indore Bus Stand and Railway Station", type: "train/bus", dist: "~200 km" },
];

export const PACKING_LIST: string[] = [
  "Official College Student ID card (mandatory for accreditation)",
  "Eligibility documents (fee proof, mark sheet, signed proforma)",
  "Championship playing kit and sport-specific footwear",
  "Personal medical supplies & required medications",
  "Light cotton clothes for daytime warmth",
  "Light layer / jacket for cooler late October evenings",
  "Reusable water bottle & sunscreen",
];

export const ACCOMMODATION_TEXT =
  "Accommodation (sharing basis, with comfortable bedding) is provided at MPTP Shirpur Campus (on-campus residential hostels with security and amenities) and MRP School (designated delegate and team lodging wing with bedding).";

export const MEAL_TIMINGS = [
  { label: "Breakfast", time: "7:00 AM – 9:30 AM" },
  { label: "Lunch", time: "12:00 PM – 2:00 PM" },
  { label: "Campus Canteen", time: "4:00 PM – 7:00 PM" },
  { label: "Dinner", time: "8:00 PM – 10:00 PM" },
];

export const PICKUP_TEXT =
  "Complimentary pick-up is arranged from all the nearest railway stations and airports. Teams should share their arrival details (mode of travel, station/airport, date, time, and total number of team members) with the Organising Committee in advance to ensure smooth transfer to campus.";

export const WEATHER_TEXT =
  "Late October in Shirpur is generally warm and dry during the afternoon (28°C–33°C) and pleasantly cool in the early morning and late evenings (18°C–22°C). Athletes should keep hydrated, use sunscreen, and bring light cotton clothing plus a light pullover or jacket for evening events.";
