import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT_DIR = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "sampledocs",
);

const SAMPLES = [
  {
    file: "coi_acord25_acme_construction.pdf",
    title: "ACORD 25 — CERTIFICATE OF LIABILITY INSURANCE",
    issueDate: "2025-04-12",
    producer: {
      name: "Sterling Insurance Brokers, LLC",
      address: "1450 Market Street, Suite 800, San Francisco, CA 94103",
      contact: "Maria Chen",
      phone: "(415) 555-2271",
      email: "mchen@sterlingins.com",
    },
    insured: {
      name: "Acme Construction Services, Inc.",
      address: "3200 Industrial Way, Oakland, CA 94601",
    },
    insurers: [
      { letter: "A", name: "Pacific Mutual Casualty Co.", naic: "12345" },
      { letter: "B", name: "Continental Surety Insurance", naic: "67890" },
      { letter: "C", name: "Westshore Excess & Umbrella", naic: "54321" },
    ],
    policies: [
      {
        type: "Commercial General Liability",
        carrier: "A",
        number: "CGL-2025-887421",
        effective: "2025-01-15",
        expires: "2026-01-15",
        limits: [
          ["Each Occurrence", "$1,000,000"],
          ["General Aggregate", "$2,000,000"],
          ["Products/Completed Ops Agg.", "$2,000,000"],
          ["Personal & Adv Injury", "$1,000,000"],
        ],
      },
      {
        type: "Automobile Liability",
        carrier: "A",
        number: "AUTO-2025-441208",
        effective: "2025-01-15",
        expires: "2026-01-15",
        limits: [["Combined Single Limit", "$1,000,000"]],
      },
      {
        type: "Umbrella Liability",
        carrier: "C",
        number: "UMB-2025-009912",
        effective: "2025-01-15",
        expires: "2026-01-15",
        limits: [
          ["Each Occurrence", "$5,000,000"],
          ["Aggregate", "$5,000,000"],
        ],
      },
      {
        type: "Workers Compensation",
        carrier: "B",
        number: "WC-2025-330017",
        effective: "2025-03-01",
        expires: "2026-03-01",
        limits: [
          ["E.L. Each Accident", "$1,000,000"],
          ["E.L. Disease - Policy Limit", "$1,000,000"],
          ["E.L. Disease - Each Employee", "$1,000,000"],
        ],
      },
    ],
    certHolder: {
      name: "Bayview Development Partners, LLC",
      address: "501 Embarcadero Road, Palo Alto, CA 94301",
    },
    description:
      "Project: Bayview Tower Phase II - 501 Embarcadero Road, Palo Alto, CA. Certificate Holder is included as Additional Insured with respect to General Liability and Automobile Liability per written contract. Waiver of Subrogation applies in favor of Certificate Holder where required by written contract.",
  },
  {
    file: "binder_globex_logistics.pdf",
    title: "INSURANCE BINDER",
    issueDate: "2025-05-03",
    producer: {
      name: "Harbor Risk Advisors",
      address: "200 East Wacker Drive, Chicago, IL 60601",
      contact: "Daniel O'Hara",
      phone: "(312) 555-9908",
      email: "dohara@harborrisk.com",
    },
    insured: {
      name: "Globex Logistics Corporation",
      address: "8800 Cargo Boulevard, Memphis, TN 38118",
    },
    insurers: [
      { letter: "A", name: "Midwest Casualty & Indemnity", naic: "22113" },
      { letter: "B", name: "Transcontinental Marine Insurance", naic: "44907" },
    ],
    policies: [
      {
        type: "Commercial General Liability",
        carrier: "A",
        number: "GL-MW-771203",
        effective: "2025-05-01",
        expires: "2025-08-01",
        limits: [
          ["Each Occurrence", "$2,000,000"],
          ["General Aggregate", "$4,000,000"],
        ],
      },
      {
        type: "Inland Marine / Cargo",
        carrier: "B",
        number: "CARGO-2025-66821",
        effective: "2025-05-01",
        expires: "2025-08-01",
        limits: [
          ["Per Conveyance", "$500,000"],
          ["Catastrophe Limit", "$2,500,000"],
        ],
      },
      {
        type: "Automobile Liability",
        carrier: "A",
        number: "BA-MW-558102",
        effective: "2025-05-01",
        expires: "2025-08-01",
        limits: [["Combined Single Limit", "$2,000,000"]],
      },
    ],
    certHolder: {
      name: "Riverside Distribution Co.",
      address: "14 Levee Road, St. Louis, MO 63102",
    },
    description:
      "This Binder is effective 2025-05-01 and expires upon issuance of the policy or 90 days from effective date, whichever occurs first. Certificate Holder named as Additional Insured on a primary and non-contributory basis per written contract dated 2025-04-22.",
  },
  {
    file: "coi_acord25_meridian_multisite.pdf",
    title: "ACORD 25 — CERTIFICATE OF LIABILITY INSURANCE",
    issueDate: "2025-03-19",
    producer: {
      name: "Vanguard Specialty Risk Services, Inc.",
      address: "2100 Ross Avenue, Suite 3400, Dallas, TX 75201",
      contact: "Jacqueline Whitfield-Ortiz",
      phone: "(214) 555-7188",
      email: "j.whitfield-ortiz@vanguardrisk.com",
    },
    insured: {
      name: "Meridian Facility Services Holdings, LLC dba Meridian FM",
      address:
        "11550 N. Stemmons Fwy, Bldg C, Dallas, TX 75229 (also d/b/a Meridian Janitorial & Grounds)",
    },
    insurers: [
      { letter: "A", name: "Lone Star National Casualty Company", naic: "10455" },
      { letter: "B", name: "Sentinel Indemnity Group, RRG", naic: "13902" },
      { letter: "C", name: "Greatlakes Excess Lines Insurance Co.", naic: "27776" },
      { letter: "D", name: "Allied Pollution Underwriters, Inc.", naic: "41188" },
    ],
    policies: [
      {
        type: "Commercial General Liability (Occurrence)",
        carrier: "A",
        number: "CGL-LSN-2025-009918-R3",
        effective: "2025-03-01",
        expires: "2026-03-01",
        limits: [
          ["Each Occurrence", "$1,000,000"],
          ["Damage to Rented Premises", "$300,000"],
          ["Med Exp (Any One Person)", "$10,000"],
          ["Personal & Adv Injury", "$1,000,000"],
          ["General Aggregate", "$2,000,000"],
          ["Products/Completed Ops Aggregate", "$2,000,000"],
        ],
      },
      {
        type: "Automobile Liability (Any Auto)",
        carrier: "A",
        number: "BA-LSN-2025-771204",
        effective: "2025-03-01",
        expires: "2026-03-01",
        limits: [["Combined Single Limit", "$1,000,000"]],
      },
      {
        type: "Umbrella Liability (Follow-Form Excess)",
        carrier: "C",
        number: "XS-GLX-2025-44021",
        effective: "2025-03-01",
        expires: "2026-03-01",
        limits: [
          ["Each Occurrence", "$10,000,000"],
          ["Aggregate", "$10,000,000"],
          ["Self-Insured Retention", "$25,000"],
        ],
      },
      {
        type: "Workers Compensation & Employers Liability",
        carrier: "B",
        number: "WC-SEN-2025-118803",
        effective: "2025-03-01",
        expires: "2026-03-01",
        limits: [
          ["E.L. Each Accident", "$1,000,000"],
          ["E.L. Disease - Policy Limit", "$1,000,000"],
          ["E.L. Disease - Each Employee", "$1,000,000"],
        ],
      },
      {
        type: "Contractors Pollution Liability",
        carrier: "D",
        number: "CPL-APU-2025-66510",
        effective: "2025-03-01",
        expires: "2026-03-01",
        limits: [
          ["Per Pollution Condition", "$2,000,000"],
          ["Aggregate", "$4,000,000"],
        ],
      },
    ],
    additionalInsureds: [
      {
        name: "Northpark REIT, L.P.",
        relationship: "Property Owner",
        appliesTo: "CGL, Auto, Umbrella",
        endorsement: "CG 20 10 04 13 / CG 20 37 04 13",
        basis: "Primary & Non-Contributory; Waiver of Subrogation applies",
      },
      {
        name: "Northpark Property Management Services, Inc.",
        relationship: "Property Manager",
        appliesTo: "CGL, Umbrella",
        endorsement: "CG 20 26 04 13",
        basis: "Primary & Non-Contributory",
      },
      {
        name: "BridgePoint Capital Partners IV, LP",
        relationship: "Lender / Mortgagee (ATIMA)",
        appliesTo: "CGL",
        endorsement: "CG 20 10 04 13",
        basis: "As respects ownership interest only",
      },
      {
        name: "City of Plano, Texas — Department of Public Works",
        relationship: "Permit Authority",
        appliesTo: "CGL, Auto",
        endorsement: "CG 20 12 05 09",
        basis: "Per municipal contract #2025-PW-0418",
      },
      {
        name: "Anyone required by written contract executed prior to loss",
        relationship: "Blanket Additional Insured",
        appliesTo: "CGL, Auto, Umbrella",
        endorsement: "Blanket AI form CG 20 33 04 13 / CG 20 38 04 13",
        basis: "Primary, Non-Contributory, Waiver of Subrogation included",
      },
    ],
    certHolder: {
      name: "Northpark REIT, L.P. c/o Northpark Property Management Services, Inc.",
      address:
        "8950 N. Central Expy, Suite 1200, Dallas, TX 75231 (Attn: Risk & Insurance Compliance)",
    },
    description:
      "RE: Janitorial, grounds maintenance, snow & ice management, parking lot sweeping, and minor handyman services performed at the following scheduled locations: (1) Northpark Center, 8687 N. Central Expy, Dallas, TX 75225; (2) Plano Legacy West Office Park, 7950 Legacy Dr, Plano, TX 75024; (3) Frisco Hall Park Campus, 3000 Internet Blvd, Frisco, TX 75034. All Additional Insureds listed in the schedule above are included on a Primary and Non-Contributory basis with Waiver of Subrogation where applicable, per written contract executed prior to loss. 30 days notice of cancellation will be provided to the Certificate Holder (10 days for non-payment of premium). Coverage is subject to all policy terms, conditions, exclusions, and endorsements.",
  },
  {
    file: "coi_acord25_brightline_tech.pdf",
    title: "ACORD 25 — CERTIFICATE OF LIABILITY INSURANCE",
    issueDate: "2025-02-28",
    producer: {
      name: "Coastal Commercial Insurance Group",
      address: "75 Federal Street, 12th Floor, Boston, MA 02110",
      contact: "Priya Raman",
      phone: "(617) 555-4410",
      email: "praman@coastalcomm.com",
    },
    insured: {
      name: "Brightline Technology Partners, LLC",
      address: "188 State Street, Cambridge, MA 02141",
    },
    insurers: [
      { letter: "A", name: "Northeastern Liability Insurance", naic: "31882" },
      { letter: "B", name: "Federal Cyber Underwriters", naic: "60014" },
    ],
    policies: [
      {
        type: "Commercial General Liability",
        carrier: "A",
        number: "CGL-NE-2025-1144",
        effective: "2025-02-01",
        expires: "2026-02-01",
        limits: [
          ["Each Occurrence", "$1,000,000"],
          ["General Aggregate", "$2,000,000"],
        ],
      },
      {
        type: "Professional Liability (E&O)",
        carrier: "B",
        number: "EO-FCU-2025-77231",
        effective: "2025-02-01",
        expires: "2026-02-01",
        limits: [
          ["Per Claim", "$3,000,000"],
          ["Aggregate", "$5,000,000"],
        ],
      },
      {
        type: "Cyber Liability",
        carrier: "B",
        number: "CYB-FCU-2025-77232",
        effective: "2025-02-01",
        expires: "2026-02-01",
        limits: [
          ["Per Claim", "$2,000,000"],
          ["Aggregate", "$2,000,000"],
        ],
      },
    ],
    certHolder: {
      name: "Cambridge Health Innovations, Inc.",
      address: "400 Technology Square, Cambridge, MA 02139",
    },
    description:
      "Coverage applies to services rendered under Master Services Agreement dated 2025-01-18. Certificate Holder is named as Additional Insured under General Liability on a primary and non-contributory basis. 30-day notice of cancellation will be provided, except 10 days for non-payment of premium.",
  },
];

function fmtUSDate(iso) {
  const [y, m, d] = iso.split("-");
  return `${m}/${d}/${y}`;
}

async function buildPdf(spec) {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  let page = pdf.addPage([612, 792]);
  const { width, height } = page.getSize();

  const margin = 40;
  const bottomMargin = 50;
  let y = height - margin;

  const ensureRoom = (needed = 12) => {
    if (y - needed < bottomMargin) {
      page = pdf.addPage([612, 792]);
      y = height - margin;
    }
  };

  const drawText = (text, opts = {}) => {
    const {
      x = margin,
      size = 9,
      font: f = font,
      color = rgb(0, 0, 0),
    } = opts;
    ensureRoom(size + 2);
    page.drawText(text, { x, y, size, font: f, color });
  };
  const lineDown = (px = 12) => {
    y -= px;
  };
  const hr = () => {
    ensureRoom(10);
    page.drawLine({
      start: { x: margin, y: y - 2 },
      end: { x: width - margin, y: y - 2 },
      thickness: 0.5,
      color: rgb(0.6, 0.6, 0.6),
    });
    lineDown(8);
  };

  drawText(spec.title, { font: bold, size: 13 });
  lineDown(16);
  drawText(`Date Issued: ${fmtUSDate(spec.issueDate)}`, { size: 9 });
  lineDown(14);
  hr();

  drawText("PRODUCER", { font: bold, size: 10 });
  lineDown(13);
  drawText(spec.producer.name);
  lineDown();
  drawText(spec.producer.address);
  lineDown();
  drawText(
    `Contact: ${spec.producer.contact}   Phone: ${spec.producer.phone}   Email: ${spec.producer.email}`,
  );
  lineDown(16);

  drawText("INSURED", { font: bold, size: 10 });
  lineDown(13);
  drawText(spec.insured.name);
  lineDown();
  drawText(spec.insured.address);
  lineDown(16);

  drawText("INSURERS AFFORDING COVERAGE", { font: bold, size: 10 });
  lineDown(13);
  for (const ins of spec.insurers) {
    drawText(`INSURER ${ins.letter}: ${ins.name}   NAIC #: ${ins.naic}`);
    lineDown();
  }
  lineDown(6);
  hr();

  drawText("COVERAGES", { font: bold, size: 10 });
  lineDown(14);

  for (const p of spec.policies) {
    drawText(`${p.type}  (Insurer ${p.carrier})`, { font: bold, size: 10 });
    lineDown(13);
    drawText(`Policy Number: ${p.number}`);
    lineDown();
    drawText(
      `Effective: ${fmtUSDate(p.effective)}    Expires: ${fmtUSDate(p.expires)}`,
    );
    lineDown();
    for (const [k, v] of p.limits) {
      drawText(`   ${k}: ${v}`);
      lineDown();
    }
    lineDown(6);
  }

  const wrap = (text, maxChars = 95) => {
    const out = [];
    const words = text.split(/\s+/);
    let line = "";
    for (const w of words) {
      if ((line + " " + w).trim().length > maxChars) {
        out.push(line.trim());
        line = w;
      } else {
        line += " " + w;
      }
    }
    if (line.trim()) out.push(line.trim());
    return out;
  };

  if (spec.additionalInsureds?.length) {
    hr();
    drawText("SCHEDULE OF ADDITIONAL INSUREDS", { font: bold, size: 10 });
    lineDown(14);
    let idx = 1;
    for (const ai of spec.additionalInsureds) {
      drawText(`${idx}.  ${ai.name}`, { font: bold });
      lineDown();
      drawText(`     Relationship: ${ai.relationship}`);
      lineDown();
      drawText(`     Applies To:   ${ai.appliesTo}`);
      lineDown();
      drawText(`     Endorsement:  ${ai.endorsement}`);
      lineDown();
      for (const ln of wrap(`Basis: ${ai.basis}`, 90)) {
        drawText(`     ${ln}`);
        lineDown();
      }
      lineDown(4);
      idx++;
    }
  }

  hr();
  drawText("DESCRIPTION OF OPERATIONS / LOCATIONS / VEHICLES", {
    font: bold,
    size: 10,
  });
  lineDown(13);
  for (const ln of wrap(spec.description)) {
    drawText(ln);
    lineDown();
  }
  lineDown(8);
  hr();

  drawText("CERTIFICATE HOLDER", { font: bold, size: 10 });
  lineDown(13);
  drawText(spec.certHolder.name);
  lineDown();
  drawText(spec.certHolder.address);
  lineDown(18);

  drawText(
    "SHOULD ANY OF THE ABOVE DESCRIBED POLICIES BE CANCELLED BEFORE THE EXPIRATION",
    { size: 8 },
  );
  lineDown(10);
  drawText(
    "DATE THEREOF, NOTICE WILL BE DELIVERED IN ACCORDANCE WITH THE POLICY PROVISIONS.",
    { size: 8 },
  );
  lineDown(18);
  drawText("Authorized Representative: ____________________________", {
    size: 9,
  });

  return await pdf.save();
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  for (const spec of SAMPLES) {
    const bytes = await buildPdf(spec);
    const path = join(OUT_DIR, spec.file);
    await writeFile(path, bytes);
    console.log(`wrote ${path} (${bytes.length} bytes)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
