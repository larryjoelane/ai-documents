/**
 * NuExtract template presets per document type.
 *
 * Leaves must be:
 *   ""  — single string value
 *   []  — list of values (model decides shape)
 *
 * NuExtract extracts text verbatim from the input; the leaf name itself
 * acts as the instruction (e.g. "policy_number" pulls policy-number-shaped
 * text). Nest dicts to express structure.
 */

export const TEMPLATES = {
  insurance: {
    date_issued: "",
    producer: {
      name: "",
      address: "",
      contact_name: "",
      phone: "",
      email: "",
    },
    named_insured: {
      name: "",
      address: "",
    },
    insurers: [
      {
        letter: "",
        name: "",
        naic_number: "",
      },
    ],
    coverages: [
      {
        type: "",
        insurer_letter: "",
        policy_number: "",
        effective_date: "",
        expiration_date: "",
        limits: {
          each_occurrence: "",
          general_aggregate: "",
          per_conveyance: "",
          catastrophe_limit: "",
          combined_single_limit: "",
        },
      },
    ],
    certificate_holder: {
      name: "",
      address: "",
    },
    description_of_operations: "",
  },

  invoice: {
    invoice_number: "",
    purchase_order_number: "",
    issue_date: "",
    due_date: "",
    vendor: {
      name: "",
      address: "",
    },
    customer: {
      name: "",
      billing_address: "",
      shipping_address: "",
    },
    line_items: [
      {
        description: "",
        quantity: "",
        unit_price: "",
        amount: "",
      },
    ],
    subtotal: "",
    tax: "",
    total: "",
    payment_terms: "",
  },

  contract: {
    contract_title: "",
    effective_date: "",
    expiration_date: "",
    parties: [
      {
        name: "",
        role: "",
        address: "",
        signatory: "",
      },
    ],
    governing_law: "",
    termination_clause: "",
    monetary_terms: [],
  },

  id: {
    document_type: "",
    document_number: "",
    person_name: "",
    date_of_birth: "",
    place_of_birth: "",
    nationality: "",
    sex: "",
    issuing_authority: "",
    issue_date: "",
    expiration_date: "",
    address: "",
  },

  receipt: {
    merchant_name: "",
    store_location: "",
    transaction_date: "",
    transaction_id: "",
    line_items: [
      {
        description: "",
        quantity: "",
        price: "",
      },
    ],
    subtotal: "",
    tax: "",
    total: "",
    payment_method: "",
    card_last_four: "",
  },

  other: {
    title: "",
    people: [],
    organizations: [],
    locations: [],
    dates: [],
    monetary_amounts: [],
  },
};

export const TEMPLATE_TYPES = Object.keys(TEMPLATES);

export function templateForType(type) {
  return TEMPLATES[type] ?? TEMPLATES.other;
}
