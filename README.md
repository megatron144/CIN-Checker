# CIN & LLPIN Checker

A clean, responsive frontend web application for validating and parsing Indian **Corporate Identity Numbers (CINs)** and **Limited Liability Partnership Identification Numbers (LLPINs)** completely in the browser — with no backend, no API calls, and no sign-in required.

**Live Demo:** [https://cin-checker-weld.vercel.app/](https://cin-checker-weld.vercel.app/)

---

## Features

- **100% Client-Side & Private** — Runs entirely in your browser with zero external requests or authentication.
- **Bulk Input & Auto-Normalization** — Paste one identifier per line; automatically trims whitespace, converts lowercase text to uppercase, and ignores blank lines.
- **Visual Error Highlighting** — Invalid entries highlight broken segment(s) in red with concise, human-readable error messages including expected vs. actual length.
- **Summary Bar & Quick Filters** — Live counts for **Total**, **Valid**, **Invalid**, **Companies**, and **LLPs**, clickable filter pills, and instant search across codes, states, NIC codes, years, company types, and errors.
- **Structured Results Table** — Displays results in exact order:
  1. **Status / Identifier** (`Valid`/`Invalid`, highlighted code, error details on invalid rows, or subtle parsed state and 5-digit NIC code on valid CIN rows)
  2. **Entity Type** (`Company`, `LLP`, or `Unknown`)
  3. **Listing Status** (`Listed`, `Unlisted`, or `N/A` for LLPs)
  4. **Year of Incorporation** (4-digit year or `N/A` for LLPs)
  5. **Company Type** (3-letter code and label or `N/A` for LLPs)
- **One-Click Sample Data & Export** — Load curated valid/invalid examples, copy the filtered table as TSV, or download results as a CSV file.

---

## Referred MCA Format

This validator follows the structural format published by the **Ministry of Corporate Affairs (MCA), India** for company CINs and LLP LLPINs.

### 1. CIN — Corporate Identity Number (21 Characters)

A CIN is an **exact 21-character** alphanumeric identifier assigned to every company registered in India.

**Example:** `L01631KA2010PTC096843` → `L` | `01631` | `KA` | `2010` | `PTC` | `096843`

| Position | Length | Segment | Validation Rule | Example |
| :--- | :---: | :--- | :--- | :--- |
| `1` | 1 | **Listing Status** | `L` (Listed) or `U` (Unlisted) | `L` |
| `2–6` | 5 | **NIC Industry Code** | 5-digit numeric code (National Industrial Classification) | `01631` |
| `7–8` | 2 | **State / UT Code** | 2-letter Indian State or Union Territory code | `KA` (Karnataka) |
| `9–12` | 4 | **Year of Incorporation** | 4-digit year from `1850` to the current year | `2010` |
| `13–15` | 3 | **Company Type Code** | Recognized 3-letter MCA company classification code | `PTC` (Private Limited) |
| `16–21` | 6 | **Registration Number** | 6-digit numeric ROC registration number | `096843` |

#### Listing Status Codes (Position 1)

| Code | Meaning |
| :---: | :--- |
| `L` | Listed |
| `U` | Unlisted |

#### Company Type Codes (Positions 13–15)

| Code | Description |
| :---: | :--- |
| `PTC` | Private Limited |
| `PLC` | Public Limited |
| `OPC` | One Person Company |
| `GOI` | Central Government Company |
| `SGC` | State Government Company |
| `NPL` | Not-for-Profit / Section 8 Company |
| `GAP` | Guarantee and Association Company |
| `FLC` | Foreign Company |
| `FTC` | Subsidiary of a Foreign Company |
| `GAT` | Guarantee and Association Company |
| `ULL` | Unlimited Company |
| `ULT` | Unlimited Private Company |
| `ULC` | Unlimited Public Company |

#### Indian State & Union Territory Codes (Positions 7–8)

Includes both current MCA codes and legacy/alternate codes still present in active historical registrations (`CG`/`CT`, `OD`/`OR`, `TG`/`TS`, `UK`/`UT`).

| Code | State / UT | Code | State / UT | Code | State / UT |
| :---: | :--- | :---: | :--- | :---: | :--- |
| `AN` | Andaman and Nicobar Islands | `HR` | Haryana | `OD` / `OR` | Odisha |
| `AP` | Andhra Pradesh | `JH` | Jharkhand | `PB` | Punjab |
| `AR` | Arunachal Pradesh | `JK` | Jammu and Kashmir | `PY` | Puducherry |
| `AS` | Assam | `KA` | Karnataka | `RJ` | Rajasthan |
| `BR` | Bihar | `KL` | Kerala | `SK` | Sikkim |
| `CH` | Chandigarh | `LA` | Ladakh | `TG` / `TS` | Telangana |
| `CG` / `CT` | Chhattisgarh | `LD` | Lakshadweep | `TN` | Tamil Nadu |
| `DD` | Daman and Diu | `MH` | Maharashtra | `TR` | Tripura |
| `DL` | Delhi | `ML` | Meghalaya | `UK` / `UT` | Uttarakhand |
| `DN` | Dadra and Nagar Haveli | `MN` | Manipur | `UP` | Uttar Pradesh |
| `GA` | Goa | `MP` | Madhya Pradesh | `WB` | West Bengal |
| `GJ` | Gujarat | `MZ` | Mizoram | | |
| `HP` | Himachal Pradesh | `NL` | Nagaland | | |

---

### 2. LLPIN — LLP Identification Number (7 or 8 Characters)

An LLPIN consists of **3 uppercase letters**, an **optional hyphen (`-`)**, and **4 digits** (`^[A-Z]{3}-?\d{4}$`).

| Format | Length | Pattern | Example |
| :--- | :---: | :--- | :--- |
| Without hyphen | 7 | `AAA0000` | `AAB5678` |
| With hyphen | 8 | `AAA-0000` | `AAA-1234` |

Because LLPINs do not encode listing status, incorporation year, or company type, those columns display `N/A` for LLP entries.

> **Disclaimer:** Validation is performed offline against MCA structural rules only. It does not query the live MCA master database to verify whether a specific company or LLP is actively registered.

---

## Tech Stack

- **React 19** & **TypeScript**
- **Tailwind CSS v4**
- **Vite 6**
- **Vitest** (unit tests)
- **Lucide React** (icons)

---

## Local Development

```bash
# Install dependencies
npm install

# Start the development server
npm run dev

# Run unit tests
npm test

# Type-check and build for production
npm run build

# Preview the production build locally
npm run preview
```

---

## Project Structure

```text
src/
├── components/
│   ├── ResultsTable.tsx    # 5-column validation results table
│   ├── SegmentedCode.tsx   # Monospace code renderer with red error highlights
│   └── SummaryBar.tsx      # Interactive summary KPI cards
├── data/
│   ├── indianCodes.ts      # MCA State/UT and company type code maps
│   └── sampleData.ts       # One-click sample CIN/LLPIN dataset
├── utils/
│   ├── export.ts           # TSV clipboard and RFC 4180 CSV export helpers
│   ├── validator.ts        # Normalization, classification, and validation logic
│   └── validator.test.ts   # Vitest unit tests
├── App.tsx                 # Main application layout and state
├── index.css               # Tailwind CSS entry point
└── main.tsx                # React root mount
```
