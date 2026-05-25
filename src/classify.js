export const TYPE_DESCRIPTIONS = {
  insurance:
    "Insurance certificate, binder, or policy document. Names insurers, policy numbers, NAIC numbers, named insured, certificate holder, additional insured, coverage limits, premiums, deductibles, effective and expiration dates.",
  invoice:
    "Sales invoice or bill from a vendor to a customer. Contains invoice number, invoice date, line items with quantities and unit prices, subtotal, tax, total amount due, billing and shipping addresses, payment terms.",
  contract:
    "Legal agreement or contract between parties. Contains whereas clauses, defined terms, governing law, termination provisions, signatories, effective dates, party names, recitals, and witness language.",
  id: "Government-issued identification document such as a passport, driver license, or national ID card. Contains person name, date of birth, place of birth, nationality, document number, issuing authority, issue date, expiration date.",
  receipt:
    "Point-of-sale receipt from a retail purchase. Contains merchant name, store location, transaction date and time, line items with prices, subtotal, tax, total, payment method, card last four digits, cashier or transaction ID.",
  other:
    "General document with people, organizations, locations, dates, monetary amounts, phone numbers, or email addresses.",
};

export const TYPE_CANDIDATES = Object.entries(TYPE_DESCRIPTIONS).map(
  ([type, description]) => ({ type, description }),
);

export const LABEL_PRESETS = {
  insurance: [
    "insurer, insurance broker",
    "policyholder, certificate holder, additional insured",
    "policy number, endorsement form",
    "NAIC number",
    "effective date, expiration date",
    "dollar amount, deductible amount",
    "person name, phone number, email address, street address",
  ],
  invoice: [
    "vendor name, customer name, billing address, shipping address",
    "invoice number, purchase order number, line item description",
    "invoice date, due date, dollar amount, tax amount",
  ],
  contract: [
    "party name, counterparty name, signatory name, governing law",
    "contract number, agreement type, termination clause",
    "effective date, expiration date, renewal date, dollar amount",
  ],
  id: [
    "person name, issuing authority, document type",
    "document number, identification number",
    "date of birth, issue date, expiration date, address",
  ],
  receipt: [
    "merchant name, store location, payment method",
    "transaction number, line item description",
    "transaction date, dollar amount, tax amount",
  ],
  other: [
    "person name, organization name, location, address",
    "identification number, reference number",
    "date, dollar amount, phone number, email address",
  ],
};

const KEYWORDS = {
  insurance: [
    "insurance",
    "binder",
    "certificate of insurance",
    "certificate holder",
    "named insured",
    "additional insured",
    "policy number",
    "naic",
    "insurer",
    "coverage",
    "deductible",
    "endorsement",
    "premium",
    "underwriter",
    "claims-made",
    "occurrence",
    "liability",
    "aggregate",
  ],
  invoice: [
    "invoice",
    "invoice number",
    "invoice date",
    "bill to",
    "ship to",
    "purchase order",
    "subtotal",
    "amount due",
    "due date",
    "remit to",
    "payment terms",
    "net 30",
    "unit price",
    "qty",
  ],
  contract: [
    "agreement",
    "this agreement",
    "whereas",
    "party of the first part",
    "counterparty",
    "governing law",
    "termination",
    "signatory",
    "in witness whereof",
    "hereby agrees",
    "effective as of",
    "shall mean",
    "force majeure",
  ],
  id: [
    "passport",
    "driver license",
    "driver's license",
    "identification card",
    "date of birth",
    "place of birth",
    "issuing authority",
    "nationality",
    "sex:",
    "dob",
    "id number",
    "license number",
  ],
  receipt: [
    "receipt",
    "thank you for your purchase",
    "merchant",
    "cashier",
    "transaction id",
    "card ending",
    "subtotal",
    "tax",
    "total",
    "change",
    "tendered",
    "auth code",
  ],
};

export function classifyDocument(text) {
  const haystack = text.toLowerCase();
  let bestType = "other";
  let bestScore = 0;
  const scores = {};

  for (const [type, keywords] of Object.entries(KEYWORDS)) {
    let score = 0;
    for (const kw of keywords) {
      if (haystack.includes(kw)) score++;
    }
    scores[type] = score;
    if (score > bestScore) {
      bestScore = score;
      bestType = type;
    }
  }

  return { docType: bestType, scores };
}

export function presetForType(docType) {
  return (LABEL_PRESETS[docType] ?? LABEL_PRESETS.other).join("\n| ");
}
