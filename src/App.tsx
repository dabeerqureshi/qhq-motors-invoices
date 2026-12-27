import { useState, type FormEvent } from "react";
import {
  ArrowDownToLine,
  CalendarDays,
  CarFront,
  Check,
  ChevronDown,
  CircleCheck,
  FileText,
  LockKeyhole,
  UserRound,
} from "lucide-react";

const cars = ["Alto", "Altis", "Mehran"] as const;
type Car = (typeof cars)[number];

type InvoiceDetails = {
  customerName: string;
  car: Car;
  totalDays: string;
  amount: string;
  invoiceDate: string;
};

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

async function createInvoicePdf(details: InvoiceDetails, invoiceNumber: string) {
  const { default: jsPDF } = await import("jspdf");
  const pdf = new jsPDF();
  const pageWidth = pdf.internal.pageSize.getWidth();
  const margin = 18;
  const rightEdge = pageWidth - margin;

  pdf.setFillColor(21, 43, 35);
  pdf.rect(0, 0, pageWidth, 66, "F");

  pdf.setFillColor(201, 242, 123);
  pdf.roundedRect(margin, 16, 13, 13, 3, 3, "F");
  pdf.setDrawColor(21, 43, 35);
  pdf.setLineWidth(0.9);
  pdf.line(margin + 3, 24, margin + 10, 24);
  pdf.line(margin + 4, 21, margin + 9, 21);

  pdf.setTextColor(255, 255, 255);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(13);
  pdf.text("QHQ MOTORS", margin + 18, 21);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  pdf.setTextColor(201, 214, 206);
  pdf.text("CAR RENTAL", margin + 18, 27);

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(24);
  pdf.setTextColor(255, 255, 255);
  pdf.text("INVOICE", rightEdge, 24, { align: "right" });
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.setTextColor(201, 214, 206);
  pdf.text(invoiceNumber, rightEdge, 33, { align: "right" });
  pdf.text(formatDate(details.invoiceDate), rightEdge, 42, { align: "right" });

  pdf.setTextColor(102, 119, 109);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(8);
  pdf.text("BILLED TO", margin, 86);
  pdf.text("RENTAL DETAILS", margin, 128);

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(18);
  pdf.setTextColor(21, 43, 35);
  pdf.text(details.customerName.trim(), margin, 96);

  pdf.setDrawColor(226, 232, 226);
  pdf.setLineWidth(0.35);
  pdf.line(margin, 110, rightEdge, 110);

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.setTextColor(77, 91, 81);
  pdf.text("Vehicle", margin, 143);
  pdf.text("Rental duration", margin, 158);
  pdf.text("Invoice date", margin, 173);

  pdf.setFont("helvetica", "bold");
  pdf.setTextColor(21, 43, 35);
  pdf.text(details.car, rightEdge, 143, { align: "right" });
  pdf.text(`${details.totalDays} ${Number(details.totalDays) === 1 ? "day" : "days"}`, rightEdge, 158, {
    align: "right",
  });
  pdf.text(formatDate(details.invoiceDate), rightEdge, 173, { align: "right" });

  pdf.setFillColor(244, 247, 242);
  pdf.roundedRect(margin, 193, pageWidth - margin * 2, 38, 3, 3, "F");
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.setTextColor(77, 91, 81);
  pdf.text("TOTAL AMOUNT", margin + 7, 207);
  pdf.setFontSize(8);
  pdf.text("PKR", margin + 7, 218);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(21);
  pdf.setTextColor(21, 43, 35);
  pdf.text(
    new Intl.NumberFormat("en-PK", { maximumFractionDigits: 2 }).format(Number(details.amount)),
    rightEdge - 7,
    217,
    { align: "right" },
  );

  pdf.setDrawColor(226, 232, 226);
  pdf.line(margin, 258, rightEdge, 258);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.setTextColor(102, 119, 109);
  pdf.text("Thank you for choosing QHQ Motors.", margin, 269);
  pdf.setFontSize(8);
  pdf.text("We appreciate your business.", margin, 276);
  pdf.setTextColor(133, 146, 137);
  pdf.text(invoiceNumber, rightEdge, 276, { align: "right" });

  const fileName = makeFileName(details.customerName, invoiceNumber);
  pdf.save(fileName);
  return fileName;
}

function App() {
  const initialDate = localDateString();
  const [details, setDetails] = useState<InvoiceDetails>({
    customerName: "",
    car: "Alto",
    totalDays: "",
    amount: "",
    invoiceDate: initialDate,
  });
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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const customerName = details.customerName.trim();
    const totalDays = Number(details.totalDays);
    const amount = Number(details.amount);

    if (!customerName || !details.invoiceDate || !Number.isInteger(totalDays) || totalDays < 1 || !Number.isFinite(amount) || amount <= 0) {
      setError("Please check the customer name, date, rental days, and amount.");
      return;
    }

    setIsSaving(true);
    try {
      const fileName = await createInvoicePdf({ ...details, customerName }, invoiceNumber);
      setSavedFile(fileName);
    } catch {
      setError("We couldn't create the PDF. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  const customerName = details.customerName.trim();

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
                  if (selectedCar) updateDetails("car", selectedCar);
                }}
              >
                {cars.map((car) => <option key={car} value={car}>{car}</option>)}
              </select>
              <ChevronDown className="select-chevron" size={17} aria-hidden="true" />
            </div>
            <span className="field-hint">Choose the vehicle for this rental.</span>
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
            </div>

            <div className="paper-divider" />
            <div className="paper-details">
              <div className="paper-detail-row"><span>Vehicle</span><strong>{details.car}</strong></div>
              <div className="paper-detail-row">
                <span>Rental duration</span>
                <strong>{details.totalDays ? `${details.totalDays} ${Number(details.totalDays) === 1 ? "day" : "days"}` : "—"}</strong>
              </div>
              <div className="paper-detail-row"><span>Invoice date</span><strong>{formatDate(details.invoiceDate)}</strong></div>
            </div>

            <div className="paper-total">
              <span>TOTAL AMOUNT<small>PKR</small></span>
              <strong>{formatAmount(details.amount)}</strong>
            </div>

            <div className="paper-footer">
              <span>Thank you for choosing QHQ Motors.</span>
              <span>We appreciate your business.</span>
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
