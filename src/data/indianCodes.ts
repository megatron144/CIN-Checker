/**
 * Official 2-letter Indian State and Union Territory codes used in MCA CINs.
 * Includes both current codes and legacy/alternate MCA codes still present
 * in active historical registrations (e.g., OR/OD, CT/CG, UT/UK, TG/TS).
 */
export const INDIAN_STATE_CODES: Record<string, string> = {
  AN: 'Andaman and Nicobar Islands',
  AP: 'Andhra Pradesh',
  AR: 'Arunachal Pradesh',
  AS: 'Assam',
  BR: 'Bihar',
  CH: 'Chandigarh',
  CG: 'Chhattisgarh',
  CT: 'Chhattisgarh',
  DD: 'Daman and Diu',
  DL: 'Delhi',
  DN: 'Dadra and Nagar Haveli',
  GA: 'Goa',
  GJ: 'Gujarat',
  HP: 'Himachal Pradesh',
  HR: 'Haryana',
  JH: 'Jharkhand',
  JK: 'Jammu and Kashmir',
  KA: 'Karnataka',
  KL: 'Kerala',
  LA: 'Ladakh',
  LD: 'Lakshadweep',
  MH: 'Maharashtra',
  ML: 'Meghalaya',
  MN: 'Manipur',
  MP: 'Madhya Pradesh',
  MZ: 'Mizoram',
  NL: 'Nagaland',
  OD: 'Odisha',
  OR: 'Odisha',
  PB: 'Punjab',
  PY: 'Puducherry',
  RJ: 'Rajasthan',
  SK: 'Sikkim',
  TG: 'Telangana',
  TN: 'Tamil Nadu',
  TR: 'Tripura',
  TS: 'Telangana',
  UK: 'Uttarakhand',
  UP: 'Uttar Pradesh',
  UR: 'Uttarakhand',
  UT: 'Uttarakhand',
  WB: 'West Bengal',
};

/**
 * Recognized 3-letter MCA company type codes at CIN positions 13–15.
 */
export const COMPANY_TYPE_CODES: Record<string, string> = {
  PTC: 'Private Limited',
  PLC: 'Public Limited',
  OPC: 'One Person Company',
  GOI: 'Central Govt. Company',
  SGC: 'State Govt. Company',
  NPL: 'Not-for-Profit (Sec. 8)',
  GAP: 'Guarantee & Assoc. Co.',
  FLC: 'Foreign Company',
  FTC: 'Foreign Subsidiary',
  GAT: 'Guarantee & Assoc. Co.',
  ULL: 'Unlimited Company',
  ULT: 'Unlimited Private Co.',
  ULC: 'Unlimited Public Co.',
};

export const MIN_INCORPORATION_YEAR = 1850;
