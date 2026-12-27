import { useState, type FormEvent } from "react";
import {
  ArrowDownToLine,
  CalendarDays,
  CarFront,
  Check,
  ChevronDown,
  Clock3,
  CircleCheck,
  FileText,
  Fuel,
  IdCard,
  Landmark,
  LockKeyhole,
  MapPin,
  Settings2,
  UserRound,
} from "lucide-react";

const cars = ["Alto", "Altis", "Mehran"] as const;
type Car = (typeof cars)[number];

type FuelGaugeDivisions = { Alto: number };

const defaultFuelGaugeDivisions: FuelGaugeDivisions = {
  Alto: 10,
};

const fuelGaugeStorageKey = "qhq-motors-fuel-gauge-divisions";

type InvoiceDetails = {
  customerName: string;
  fatherName: string;
  idCardNumber: string;
  address: string;
  city: string;
  car: Car;
  totalDays: string;
  rentalTime: string;
  fuelCells: string;
  fuelLevel: string;
  amount: string;
  paymentMethod: "Bank transfer" | "Cash received" | "";
  invoiceDate: string;
};

function loadFuelGaugeDivisions(): { divisions: FuelGaugeDivisions; error: string } {
  try {
    const savedSettings = window.localStorage.getItem(fuelGaugeStorageKey);
    if (!savedSettings) return { divisions: defaultFuelGaugeDivisions, error: "" };

    const parsedSettings: unknown = JSON.parse(savedSettings);
    if (!parsedSettings || typeof parsedSettings !== "object") {
      return { divisions: defaultFuelGaugeDivisions, error: "Saved fuel gauge settings are invalid. Please set them again." };
    }

    const savedAltoDivisions = (parsedSettings as Record<string, unknown>).Alto;
    const divisions = {
      Alto:
        typeof savedAltoDivisions === "number" &&
        Number.isInteger(savedAltoDivisions) &&
        savedAltoDivisions >= 1 &&
        savedAltoDivisions <= 30
          ? savedAltoDivisions
          : defaultFuelGaugeDivisions.Alto,
    };
    return { divisions, error: "" };
  } catch {
    return { divisions: defaultFuelGaugeDivisions, error: "Fuel gauge settings could not be loaded from this device." };
  }
}

function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function createInvoiceNumber(date: string) {
  const datePart = date.replaceAll("-", "");
  const timePart = String(Date.now()).slice(-5);
  return `QHM-${datePart}-${timePart}`;
}

function formatDate(date: string) {
  if (!date) return "Select a date";
  return new Intl.DateTimeFormat("en-PK", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${date}T12:00:00`));
}

function formatAmount(amount: string) {
  const numericAmount = Number(amount);
  if (!amount || !Number.isFinite(numericAmount)) return "PKR 0";
  return `PKR ${new Intl.NumberFormat("en-PK", {
    maximumFractionDigits: 2,
  }).format(numericAmount)}`;
}

function makeFileName(customerName: string, invoiceNumber: string) {
  const customerSlug = customerName
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
  return `${customerSlug || "customer"}-${invoiceNumber.toLowerCase()}.pdf`;
}

function FuelCells({ total, filled }: { total: number; filled: number | null }) {
  return (
    <div className="fuel-gauge-cells" role="img" aria-label={filled === null ? "Fuel gauge, empty selection" : `Fuel gauge, ${filled} of ${total} cells`}>
      {Array.from({ length: total }, (_, index) => (
        <span className={filled !== null && index < filled ? "fuel-cell filled" : "fuel-cell"} key={index} />
      ))}
    </div>
  );
}

function AnalogFuelGauge({ car, level }: { car: Car; level: number }) {
  const ticks = Array.from({ length: 9 }, (_, index) => {
    const angle = Math.PI - (index * Math.PI) / 8;
    const innerRadius = index % 4 === 0 ? 35 : 40;
    return {
      x1: 60 + 46 * Math.cos(angle),
      y1: 62 - 46 * Math.sin(angle),
      x2: 60 + innerRadius * Math.cos(angle),
      y2: 62 - innerRadius * Math.sin(angle),
    };
  });
  const needleAngle = Math.PI - (Math.PI * level) / 100;

  return (
    <svg
      className="analog-gauge"
      viewBox="0 0 120 82"
      role="img"
      aria-label={`${car} fuel gauge at ${level}% from E to F`}
    >
      <path className="analog-gauge-arc" d="M 14 62 A 46 46 0 0 1 106 62" />
      {ticks.map((tick, index) => (
        <line
          className="analog-gauge-tick"
          key={index}
          x1={tick.x1}
          y1={tick.y1}
          x2={tick.x2}
          y2={tick.y2}
        />
      ))}
      <line
        className="analog-gauge-needle"
        x1="60"
        y1="62"
        x2={60 + 34 * Math.cos(needleAngle)}
        y2={62 - 34 * Math.sin(needleAngle)}
      />
      <circle className="analog-gauge-hub" cx="60" cy="62" r="3.5" />
      <text className="analog-gauge-label" x="10" y="78">E</text>
      <text className="analog-gauge-label" x="110" y="78" textAnchor="end">F</text>
    </svg>
  );
}

async function createInvoicePdf(details: InvoiceDetails & { fuelCellCount: number }, invoiceNumber: string) {
  const { default: jsPDF } = await import("jspdf");
  const pdf = new jsPDF();
  const pageWidth = pdf.internal.pageSize.getWidth();
  const margin = 18;
  const rightEdge = pageWidth - margin;

  pdf.setFillColor(237, 239, 237);
  pdf.rect(0, 0, pageWidth, 66, "F");
  pdf.setDrawColor(173, 180, 174);
  pdf.setLineWidth(0.5);
  pdf.rect(margin, 12, rightEdge - margin, 39, "S");

  pdf.setFillColor(221, 224, 221);
  pdf.setDrawColor(154, 162, 155);
  pdf.roundedRect(margin + 3, 16, 13, 13, 3, 3, "FD");
  pdf.setDrawColor(55, 64, 57);
  pdf.setLineWidth(0.9);
  pdf.line(margin + 6, 24, margin + 13, 24);
  pdf.line(margin + 7, 21, margin + 12, 21);

  pdf.setTextColor(39, 46, 40);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(13);
  pdf.text("QHQ MOTORS", margin + 18, 21);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  pdf.setTextColor(83, 91, 84);
  pdf.text("CAR RENTAL", margin + 18, 27);

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(24);
  pdf.setTextColor(39, 46, 40);
  pdf.text("INVOICE", rightEdge, 24, { align: "right" });
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.setTextColor(83, 91, 84);
  pdf.text(invoiceNumber, rightEdge, 33, { align: "right" });
  pdf.text(formatDate(details.invoiceDate), rightEdge, 42, { align: "right" });

  pdf.setTextColor(102, 119, 109);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(8);
  pdf.text("BILLED TO", margin, 79);

  const contentWidth = pageWidth - margin * 2;
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(15);
  pdf.setTextColor(21, 43, 35);
  const customerNameLines = pdf.splitTextToSize(details.customerName.trim(), contentWidth);
  const nameY = 89;
  pdf.text(customerNameLines, margin, nameY);

  const detailColumnGap = 8;
  const detailColumnWidth = (contentWidth - detailColumnGap) / 2;
  const identityLabelY = nameY + customerNameLines.length * 6.5 + 3;
  const identityValueY = identityLabelY + 4;
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(7);
  pdf.setTextColor(102, 119, 109);
  pdf.text("FATHER NAME", margin, identityLabelY);
  pdf.text("ID CARD NO.", margin + detailColumnWidth + detailColumnGap, identityLabelY);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  pdf.setTextColor(44, 59, 48);
  const fatherNameLines = pdf.splitTextToSize(details.fatherName, detailColumnWidth);
  const idCardLines = pdf.splitTextToSize(details.idCardNumber, detailColumnWidth);
  pdf.text(fatherNameLines, margin, identityValueY);
  pdf.text(idCardLines, margin + detailColumnWidth + detailColumnGap, identityValueY);

  const identityHeight = Math.max(fatherNameLines.length, idCardLines.length) * 4.5;
  const addressLabelY = identityValueY + identityHeight + 4;
  const addressValueY = addressLabelY + 4;
  const cityColumnWidth = 35;
  const addressLines = pdf.splitTextToSize(details.address, contentWidth - cityColumnWidth - 8);
  const cityLines = pdf.splitTextToSize(details.city, cityColumnWidth);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(7);
  pdf.setTextColor(102, 119, 109);
  pdf.text("ADDRESS", margin, addressLabelY);
  pdf.text("CITY", rightEdge - cityColumnWidth, addressLabelY);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  pdf.setTextColor(44, 59, 48);
  pdf.text(addressLines, margin, addressValueY);
  pdf.text(cityLines, rightEdge, addressValueY, { align: "right" });

  const dividerY = addressValueY + Math.max(addressLines.length, cityLines.length) * 4.5 + 4;
  pdf.setDrawColor(226, 232, 226);
  pdf.setLineWidth(0.35);
  pdf.line(margin, dividerY, rightEdge, dividerY);

  const rentalHeadingY = dividerY + 12;
  const rowStartY = rentalHeadingY + 12;
  const rentalRows: [string, string][] = [
    ["Vehicle", details.car],
    ["Rental duration", `${details.totalDays} ${Number(details.totalDays) === 1 ? "day" : "days"}`],
    ["Rental time", details.rentalTime],
    ["Invoice date", formatDate(details.invoiceDate)],
    ["Payment method", details.paymentMethod],
    [
      "Petrol level",
      details.car === "Alto"
        ? `${details.fuelCells} / ${details.fuelCellCount} cells (E to F)`
        : `${details.fuelLevel}% from E to F`,
    ],
  ];
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(8);
  pdf.setTextColor(102, 119, 109);
  pdf.text("RENTAL DETAILS", margin, rentalHeadingY);
  rentalRows.forEach(([label, value], index) => {
    const y = rowStartY + index * 9;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.setTextColor(77, 91, 81);
    pdf.text(label, margin, y);
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(21, 43, 35);
    pdf.text(value, rightEdge, y, { align: "right" });
  });

  const meterY = rowStartY + rentalRows.length * 9 - 1;
  let amountTop: number;
  if (details.car === "Alto") {
    const meterWidth = Math.min(contentWidth, 150);
    const cellGap = 0.7;
    const cellWidth = (meterWidth - (details.fuelCellCount - 1) * cellGap) / details.fuelCellCount;
    for (let index = 0; index < details.fuelCellCount; index += 1) {
      const x = margin + index * (cellWidth + cellGap);
      const filled = index < Number(details.fuelCells);
      pdf.setDrawColor(177, 181, 178);
      pdf.setFillColor(filled ? 132 : 242, filled ? 136 : 243, filled ? 133 : 242);
      pdf.roundedRect(x, meterY, cellWidth, 2, 0.4, 0.4, "FD");
    }
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(6);
    pdf.setTextColor(102, 119, 109);
    pdf.text("E", margin, meterY + 5);
    pdf.text("F", margin + meterWidth, meterY + 5, { align: "right" });
    amountTop = meterY + 10;
  } else {
    const centerX = rightEdge - 17;
    const centerY = meterY + 16;
    const radius = 12;
    pdf.setDrawColor(170, 174, 171);
    pdf.setLineWidth(0.6);
    for (let index = 0; index < 16; index += 1) {
      const firstAngle = Math.PI - (index * Math.PI) / 16;
      const secondAngle = Math.PI - ((index + 1) * Math.PI) / 16;
      pdf.line(
        centerX + radius * Math.cos(firstAngle),
        centerY - radius * Math.sin(firstAngle),
        centerX + radius * Math.cos(secondAngle),
        centerY - radius * Math.sin(secondAngle),
      );
    }
    for (let index = 0; index <= 8; index += 1) {
      const angle = Math.PI - (index * Math.PI) / 8;
      const innerRadius = index % 2 === 0 ? 8 : 10;
      pdf.line(
        centerX + radius * Math.cos(angle),
        centerY - radius * Math.sin(angle),
        centerX + innerRadius * Math.cos(angle),
        centerY - innerRadius * Math.sin(angle),
      );
    }
    const needleAngle = Math.PI - (Math.PI * Number(details.fuelLevel)) / 100;
    pdf.setDrawColor(57, 62, 58);
    pdf.setLineWidth(0.8);
    pdf.line(
      centerX,
      centerY,
      centerX + 10 * Math.cos(needleAngle),
      centerY - 10 * Math.sin(needleAngle),
    );
    pdf.setFillColor(133, 138, 134);
    pdf.circle(centerX, centerY, 1.2, "F");
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(6);
    pdf.setTextColor(102, 119, 109);
    pdf.text("E", centerX - radius - 2, centerY + 4);
    pdf.text("F", centerX + radius + 2, centerY + 4, { align: "right" });
    amountTop = meterY + 27;
  }

  pdf.setFillColor(238, 240, 238);
  pdf.setDrawColor(173, 180, 174);
  pdf.setLineWidth(0.45);
  pdf.roundedRect(margin, amountTop, contentWidth, 36, 3, 3, "FD");
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.setTextColor(77, 91, 81);
  pdf.text("TOTAL AMOUNT", margin + 7, amountTop + 14);
  pdf.setFontSize(8);
  pdf.text("PKR", margin + 7, amountTop + 25);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(21);
  pdf.setTextColor(21, 43, 35);
  pdf.text(
    new Intl.NumberFormat("en-PK", { maximumFractionDigits: 2 }).format(Number(details.amount)),
    rightEdge - 7,
    amountTop + 24,
    { align: "right" },
  );

  const footerLineY = Math.max(258, amountTop + 45);
  pdf.setDrawColor(226, 232, 226);
  pdf.line(margin, footerLineY, rightEdge, footerLineY);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.setTextColor(102, 119, 109);
  pdf.text("Thank you for choosing QHQ Motors.", margin, footerLineY + 11);
  pdf.setFontSize(8);
  pdf.text("We appreciate your business.", margin, footerLineY + 18);
  const signatureLineStart = rightEdge - 55;
  pdf.setDrawColor(133, 139, 134);
  pdf.setLineWidth(0.45);
  pdf.line(signatureLineStart, footerLineY + 9, rightEdge, footerLineY + 9);
  pdf.setFontSize(7);
  pdf.setTextColor(83, 91, 84);
  pdf.text("CUSTOMER SIGNATURE", rightEdge, footerLineY + 16, { align: "right" });

  const fileName = makeFileName(details.customerName, invoiceNumber);
  pdf.save(fileName);
  return fileName;
}

function App() {
  const initialDate = localDateString();
  const [details, setDetails] = useState<InvoiceDetails>({
    customerName: "",
    fatherName: "",
    idCardNumber: "",
    address: "",
    city: "",
    car: "Alto",
    totalDays: "",
    rentalTime: "",
    fuelCells: "",
    fuelLevel: "50",
    amount: "",
    paymentMethod: "",
    invoiceDate: initialDate,
  });
  const [fuelGaugeSettings, setFuelGaugeSettings] = useState(loadFuelGaugeDivisions);
  const [invoiceNumber, setInvoiceNumber] = useState(() => createInvoiceNumber(initialDate));
  const [savedFile, setSavedFile] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  function updateDetails<K extends keyof InvoiceDetails>(key: K, value: InvoiceDetails[K]) {
    setDetails((current) => ({ ...current, [key]: value }));
    if (key === "invoiceDate" || savedFile) {
      const nextDate = key === "invoiceDate" ? String(value) : details.invoiceDate;
      setInvoiceNumber(createInvoiceNumber(nextDate));
    }
    setSavedFile("");
    setError("");
  }

  function updateFuelGaugeDivisions(value: number) {
    if (!Number.isInteger(value) || value < 1 || value > 30) return;
    const divisions = { Alto: value };
    try {
      window.localStorage.setItem(fuelGaugeStorageKey, JSON.stringify(divisions));
      setFuelGaugeSettings({ divisions, error: "" });
      if (details.car === "Alto" && Number(details.fuelCells) > value) {
        setDetails((current) => ({ ...current, fuelCells: "" }));
      }
      setSavedFile("");
    } catch {
      setFuelGaugeSettings((current) => ({ ...current, error: "Fuel gauge settings could not be saved on this device." }));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const customerName = details.customerName.trim();
    const totalDays = Number(details.totalDays);
    const amount = Number(details.amount);

    const fuelCells = Number(details.fuelCells);
    const fuelCellCount = fuelGaugeSettings.divisions.Alto;
    const invalidFuelLevel = details.car === "Alto"
      ? !Number.isInteger(fuelCells) || fuelCells < 0 || fuelCells > fuelCellCount
      : !Number.isInteger(Number(details.fuelLevel)) || Number(details.fuelLevel) < 0 || Number(details.fuelLevel) > 100;
    if (!customerName || !details.fatherName.trim() || !details.idCardNumber.trim() || !details.address.trim() || !details.city.trim() || !details.rentalTime || !details.invoiceDate || !details.paymentMethod || !Number.isInteger(totalDays) || totalDays < 1 || invalidFuelLevel || !Number.isFinite(amount) || amount <= 0) {
      setError("Please complete the customer, rental, fuel level, payment method, date, and amount fields.");
      return;
    }

    setIsSaving(true);
    try {
      const fileName = await createInvoicePdf(
        { ...details, customerName, fuelCells: String(fuelCells), fuelLevel: String(Number(details.fuelLevel)), fuelCellCount },
        invoiceNumber,
      );
      setSavedFile(fileName);
    } catch {
      setError("We couldn't create the PDF. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  const customerName = details.customerName.trim();
  const selectedFuelCells = details.fuelCells === "" ? null : Number(details.fuelCells);
  const selectedFuelCellCount = fuelGaugeSettings.divisions.Alto;
  const selectedFuelLevel = Number(details.fuelLevel);

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="QHQ Motors invoice desk home">
          <span className="brand-mark" aria-hidden="true">
            <CarFront size={22} strokeWidth={1.8} />
          </span>
          <span className="brand-copy">
            <strong>QHQ MOTORS</strong>
            <span>RENTAL DESK</span>
          </span>
        </a>
        <div className="privacy-pill">
          <LockKeyhole size={14} strokeWidth={2} />
          <span>Private by design</span>
        </div>
      </header>

      <section className="intro">
        <div>
          <div className="eyebrow"><span /> SIMPLE INVOICING FOR YOUR RENTALS</div>
          <h1>Every rental,<br className="mobile-break" /> <span>one clean record.</span></h1>
          <p>Create a customer-ready invoice and save it straight to this device as a PDF.</p>
        </div>
        <div className="intro-note">
          <span className="note-icon"><FileText size={18} /></span>
          <span><strong>No account. No database.</strong><br />Your invoices stay with you.</span>
        </div>
      </section>

      <section className="workspace" aria-label="Create rental invoice">
        <form className="form-card" onSubmit={handleSubmit}>
          <div className="card-heading">
            <div>
              <span className="section-label">NEW DOCUMENT</span>
              <h2>Invoice details</h2>
            </div>
            <span className="draft-badge"><span /> Draft</span>
          </div>

          <div className="field-group">
            <label htmlFor="customer-name">Customer name <span className="required">*</span></label>
            <div className="input-wrap">
              <UserRound size={18} aria-hidden="true" />
              <input
                id="customer-name"
                type="text"
                autoComplete="name"
                placeholder="e.g. Ahmed Khan"
                maxLength={80}
                required
                value={details.customerName}
                onChange={(event) => updateDetails("customerName", event.target.value)}
              />
            </div>
          </div>

          <div className="field-row">
            <div className="field-group">
              <label htmlFor="father-name">Father name <span className="required">*</span></label>
              <div className="input-wrap">
                <UserRound size={18} aria-hidden="true" />
                <input
                  id="father-name"
                  type="text"
                  autoComplete="off"
                  placeholder="e.g. Muhammad Khan"
                  maxLength={80}
                  required
                  value={details.fatherName}
                  onChange={(event) => updateDetails("fatherName", event.target.value)}
                />
              </div>
            </div>
            <div className="field-group">
              <label htmlFor="id-card-number">ID card no. <span className="required">*</span></label>
              <div className="input-wrap">
                <IdCard size={18} aria-hidden="true" />
                <input
                  id="id-card-number"
                  type="text"
                  autoComplete="off"
                  placeholder="e.g. 35202-1234567-1"
                  maxLength={30}
                  required
                  value={details.idCardNumber}
                  onChange={(event) => updateDetails("idCardNumber", event.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="field-group">
            <label htmlFor="address">Address <span className="required">*</span></label>
            <div className="input-wrap textarea-wrap">
              <MapPin size={18} aria-hidden="true" />
              <textarea
                id="address"
                autoComplete="street-address"
                placeholder="Street and area"
                maxLength={160}
                required
                rows={2}
                value={details.address}
                onChange={(event) => updateDetails("address", event.target.value)}
              />
            </div>
          </div>

          <div className="field-group">
            <label htmlFor="city">City <span className="required">*</span></label>
            <div className="input-wrap">
              <MapPin size={18} aria-hidden="true" />
              <input
                id="city"
                type="text"
                autoComplete="address-level2"
                placeholder="e.g. Lahore"
                maxLength={60}
                required
                value={details.city}
                onChange={(event) => updateDetails("city", event.target.value)}
              />
            </div>
          </div>

          <div className="field-group">
            <label htmlFor="car">Car <span className="required">*</span></label>
            <div className="input-wrap select-wrap">
              <CarFront size={18} aria-hidden="true" />
              <select
                id="car"
                required
                value={details.car}
                onChange={(event) => {
                  const selectedCar = cars.find((car) => car === event.target.value);
                  if (selectedCar) {
                    setDetails((current) => ({ ...current, car: selectedCar, fuelCells: "" }));
                    setSavedFile("");
                    setError("");
                  }
                }}
              >
                {cars.map((car) => <option key={car} value={car}>{car}</option>)}
              </select>
              <ChevronDown className="select-chevron" size={17} aria-hidden="true" />
            </div>
            <span className="field-hint">Alto uses cells; Altis and Mehran use an E-to-F meter pointer.</span>
          </div>

          <div className="field-row">
            <div className="field-group">
              <label htmlFor="total-days">Total days <span className="required">*</span></label>
              <div className="input-wrap">
                <CalendarDays size={18} aria-hidden="true" />
                <input
                  id="total-days"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  max="3650"
                  step="1"
                  placeholder="e.g. 3"
                  required
                  value={details.totalDays}
                  onChange={(event) => updateDetails("totalDays", event.target.value)}
                />
                <span className="input-suffix">days</span>
              </div>
            </div>
            <div className="field-group">
              <label htmlFor="rental-time">Rental time <span className="required">*</span></label>
              <div className="input-wrap">
                <Clock3 size={18} aria-hidden="true" />
                <input
                  id="rental-time"
                  type="time"
                  required
                  value={details.rentalTime}
                  onChange={(event) => updateDetails("rentalTime", event.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="field-group">
            {details.car === "Alto" ? (
              <>
                <label htmlFor="fuel-cells">Petrol cells (E to F) <span className="required">*</span></label>
                <div className="input-wrap select-wrap">
                  <Fuel size={18} aria-hidden="true" />
                  <select
                    id="fuel-cells"
                    required
                    value={details.fuelCells}
                    onChange={(event) => updateDetails("fuelCells", event.target.value)}
                  >
                    <option value="">Select fuel level</option>
                    {Array.from({ length: selectedFuelCellCount + 1 }, (_, cells) => (
                      <option key={cells} value={cells}>
                        {cells === 0 ? `0 / ${selectedFuelCellCount} cells (Empty)` : `${cells} / ${selectedFuelCellCount} cells${cells === selectedFuelCellCount ? " (Full)" : ""}`}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="select-chevron" size={17} aria-hidden="true" />
                </div>
                <div className="fuel-level-preview">
                  <span>E</span>
                  <FuelCells total={selectedFuelCellCount} filled={selectedFuelCells} />
                  <span>F</span>
                </div>
              </>
            ) : (
              <>
                <label htmlFor="fuel-level">Petrol gauge position (E to F) <span className="required">*</span></label>
                <div className="analog-fuel-control">
                  <div className="analog-gauge-row">
                    <AnalogFuelGauge car={details.car} level={selectedFuelLevel} />
                    <strong>{selectedFuelLevel}%<small>from E to F</small></strong>
                  </div>
                  <input
                    id="fuel-level"
                    className="fuel-range"
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    aria-label={`${details.car} fuel gauge position from E to F`}
                    value={details.fuelLevel}
                    onChange={(event) => updateDetails("fuelLevel", event.target.value)}
                  />
                  <div className="analog-range-labels"><span>E · Empty</span><span>F · Full</span></div>
                </div>
              </>
            )}
          </div>

          <details className="gauge-settings">
            <summary><Settings2 size={15} /> Admin: set Alto fuel cells</summary>
            <p>Set the number of Alto fuel gauge cells from empty (E) to full (F). This setting stays on this device.</p>
            <div className="gauge-setting-row">
              <label htmlFor="gauge-alto">Alto</label>
              <div className="gauge-setting-input">
                <input
                  id="gauge-alto"
                  type="number"
                  min="1"
                  max="30"
                  step="1"
                  aria-label="Alto fuel gauge cells from E to F"
                  value={fuelGaugeSettings.divisions.Alto}
                  onChange={(event) => updateFuelGaugeDivisions(event.currentTarget.valueAsNumber)}
                />
                <span>cells E to F</span>
              </div>
            </div>
            <span className="field-hint">Altis and Mehran use a scrollable analog needle instead of cells.</span>
            {fuelGaugeSettings.error && <p className="settings-error" role="alert">{fuelGaugeSettings.error}</p>}
          </details>

          <div className="field-row">
            <div className="field-group">
              <label htmlFor="amount">Amount <span className="required">*</span></label>
              <div className="input-wrap amount-wrap">
                <span className="currency-prefix">PKR</span>
                <input
                  id="amount"
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  step="0.01"
                  placeholder="e.g. 15,000"
                  required
                  value={details.amount}
                  onChange={(event) => updateDetails("amount", event.target.value)}
                />
              </div>
            </div>
            <div className="field-group">
              <label htmlFor="payment-method">Payment method <span className="required">*</span></label>
              <div className="input-wrap select-wrap">
                <Landmark size={18} aria-hidden="true" />
                <select
                  id="payment-method"
                  required
                  value={details.paymentMethod}
                  onChange={(event) => {
                    const method = event.target.value;
                    if (method === "Bank transfer" || method === "Cash received") {
                      updateDetails("paymentMethod", method);
                    }
                  }}
                >
                  <option value="">Select payment method</option>
                  <option value="Bank transfer">Bank transfer</option>
                  <option value="Cash received">Cash received</option>
                </select>
                <ChevronDown className="select-chevron" size={17} aria-hidden="true" />
              </div>
            </div>
          </div>

          <div className="field-group date-field">
            <label htmlFor="invoice-date">Invoice date <span className="required">*</span></label>
            <div className="input-wrap">
              <CalendarDays size={18} aria-hidden="true" />
              <input
                id="invoice-date"
                type="date"
                required
                value={details.invoiceDate}
                onChange={(event) => updateDetails("invoiceDate", event.target.value)}
              />
            </div>
          </div>

          {error && <p className="form-message error-message" role="alert">{error}</p>}
          {savedFile && (
            <p className="form-message success-message" role="status">
              <CircleCheck size={17} aria-hidden="true" />
              <span>              <strong>PDF download started</strong><small>{savedFile}</small></span>
            </p>
          )}

          <button className="save-button" type="submit" disabled={isSaving}>
            <ArrowDownToLine size={19} strokeWidth={2.2} />
            {isSaving ? "Creating your PDF..." : "Save invoice as PDF"}
            {!isSaving && <span className="button-arrow" aria-hidden="true">↗</span>}
          </button>
          <p className="privacy-caption">
            <LockKeyhole size={13} /> PDF downloads to your device. No invoice data is uploaded.
          </p>
        </form>

        <aside className="preview-column" aria-label="Invoice preview">
          <div className="preview-heading">
            <div>
              <span className="section-label">LIVE PREVIEW</span>
              <h2>Ready when you are</h2>
            </div>
            <span className="preview-status"><Check size={13} /> Live</span>
          </div>

          <div className="invoice-paper">
            <div className="paper-top">
              <div className="paper-brand">
                <span className="paper-mark"><CarFront size={19} /></span>
                <span><strong>QHQ MOTORS</strong><small>CAR RENTAL</small></span>
              </div>
              <span className="invoice-tag">INVOICE</span>
            </div>

            <div className="paper-number">
              <span>INVOICE NO.</span>
              <strong>{invoiceNumber}</strong>
            </div>

            <div className="paper-customer">
              <span className="paper-label">BILLED TO</span>
              <strong>{customerName || "Customer name"}</strong>
              <div className="paper-customer-info">
                <span><small>Father</small>{details.fatherName || "—"}</span>
                <span><small>ID card</small>{details.idCardNumber || "—"}</span>
                <span><small>Address</small>{details.address || "—"}</span>
                <span><small>City</small>{details.city || "—"}</span>
              </div>
            </div>

            <div className="paper-divider" />
            <div className="paper-details">
              <div className="paper-detail-row"><span>Payment method</span><strong>{details.paymentMethod || "—"}</strong></div>
              <div className="paper-detail-row"><span>Vehicle</span><strong>{details.car}</strong></div>
              <div className="paper-detail-row">
                <span>Rental duration</span>
                <strong>{details.totalDays ? `${details.totalDays} ${Number(details.totalDays) === 1 ? "day" : "days"}` : "—"}</strong>
              </div>
              <div className="paper-detail-row"><span>Rental time</span><strong>{details.rentalTime || "—"}</strong></div>
              <div className="paper-detail-row"><span>Invoice date</span><strong>{formatDate(details.invoiceDate)}</strong></div>
              <div className="paper-detail-row">
                <span>Petrol level</span>
                <strong>
                  {details.car === "Alto"
                    ? selectedFuelCells === null
                      ? "—"
                      : `${selectedFuelCells} / ${selectedFuelCellCount} cells`
                    : `${selectedFuelLevel}% from E`}
                </strong>
              </div>
              {details.car === "Alto" ? (
                <div className="paper-fuel-meter">
                  <span>E</span>
                  <FuelCells total={selectedFuelCellCount} filled={selectedFuelCells} />
                  <span>F</span>
                </div>
              ) : (
                <div className="paper-analog-meter">
                  <AnalogFuelGauge car={details.car} level={selectedFuelLevel} />
                </div>
              )}
            </div>

            <div className="paper-total">
              <span>TOTAL AMOUNT<small>PKR</small></span>
              <strong>{formatAmount(details.amount)}</strong>
            </div>

            <div className="paper-footer">
              <span>Thank you for choosing QHQ Motors.</span>
              <span>We appreciate your business.</span>
            </div>
            <div className="paper-signature">
              <span aria-hidden="true" />
              <small>Customer signature</small>
            </div>
          </div>
          <div className="preview-footnote">
            <span className="footnote-icon"><ArrowDownToLine size={15} /></span>
            <span>Your PDF is named after your customer, so it’s easy to find later.</span>
          </div>
        </aside>
      </section>

      <footer className="page-footer">
        <span>QHQ MOTORS <i>·</i> RENTAL INVOICE DESK</span>
        <span>Made for the road ahead <span aria-hidden="true">↗</span></span>
      </footer>
    </main>
  );
}

export default App;
