(() => {
  "use strict";

  const STORAGE_KEY = "rosaire-workflow-demo-v1";
  const STATUS_LABELS = {
    review: "Needs review",
    exception: "Exception",
    approved: "Approved",
    hold: "On hold",
    needs_info: "Needs information"
  };

  const SAMPLE_RECORDS = [
    {
      id: "INV-2048",
      supplier: "Aster Grove Supply Co.",
      received: "2026-11-28",
      invoiceDate: "2026-11-26",
      invoiceNumber: "AG-8841",
      purchaseOrder: "PO-3198",
      currency: "EUR",
      amount: 1240.50,
      expectedAmount: 1240.50,
      confidence: 0.98,
      exceptions: [],
      status: "review",
      reviewerNote: ""
    },
    {
      id: "INV-2049",
      supplier: "Northfield Components Ltd.",
      received: "2026-11-28",
      invoiceDate: "2026-11-24",
      invoiceNumber: "NC-22074",
      purchaseOrder: "PO-1442",
      currency: "USD",
      amount: 3980.00,
      expectedAmount: 3890.00,
      confidence: 0.94,
      exceptions: ["Invoice total differs from the purchase order by $90.00."],
      status: "exception",
      reviewerNote: ""
    },
    {
      id: "INV-2050",
      supplier: "Juniper Freight Studio",
      received: "2026-11-27",
      invoiceDate: "2026-11-25",
      invoiceNumber: "JF-55106",
      purchaseOrder: "Not found",
      currency: "GBP",
      amount: 862.40,
      expectedAmount: null,
      confidence: 0.81,
      exceptions: ["Purchase order reference is missing from the source record."],
      status: "exception",
      reviewerNote: ""
    },
    {
      id: "INV-2051",
      supplier: "Meridian Office Goods",
      received: "2026-11-27",
      invoiceDate: "2026-11-22",
      invoiceNumber: "MO-7332",
      purchaseOrder: "PO-7001",
      currency: "CAD",
      amount: 421.75,
      expectedAmount: 421.75,
      confidence: 0.96,
      exceptions: ["A possible duplicate invoice number exists for this supplier."],
      status: "exception",
      reviewerNote: ""
    },
    {
      id: "INV-2052",
      supplier: "Harborlight Packaging Group",
      received: "2026-11-26",
      invoiceDate: "2026-11-21",
      invoiceNumber: "HP-10907",
      purchaseOrder: "PO-8841",
      currency: "AUD",
      amount: 2185.00,
      expectedAmount: 2185.00,
      confidence: 0.97,
      exceptions: [],
      status: "review",
      reviewerNote: ""
    },
    {
      id: "INV-2053",
      supplier: "Cedarline Trade Services",
      received: "2026-11-26",
      invoiceDate: "2026-11-20",
      invoiceNumber: "CT-46105",
      purchaseOrder: "PO-6150",
      currency: "SGD",
      amount: 760.25,
      expectedAmount: 760.25,
      confidence: 0.89,
      exceptions: ["One line-item description has low extraction confidence."],
      status: "exception",
      reviewerNote: ""
    }
  ];

  let records = loadRecords();
  let events = loadEvents();
  let selectedId = records[0]?.id ?? null;
  let draftNote = records.find((record) => record.id === selectedId)?.reviewerNote ?? "";
  let activeFilter = "all";
  let searchTerm = "";
  let toastTimer = null;

  const el = (id) => document.getElementById(id);
  const queueBody = el("queueBody");
  const emptyState = el("emptyState");
  const searchInput = el("searchInput");
  const reviewerNote = el("reviewerNote");
  const approveButton = el("approveButton");
  const holdButton = el("holdButton");
  const exportButton = el("exportButton");
  const toast = el("toast");

  function copySamples() {
    return SAMPLE_RECORDS.map((record) => ({
      ...record,
      exceptions: [...record.exceptions]
    }));
  }

  function loadRecords() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (!Array.isArray(saved)) return copySamples();
      const savedById = new Map(saved.map((record) => [record.id, record]));
      return copySamples().map((sample) => {
        const stored = savedById.get(sample.id);
        if (!stored || !["review", "exception", "approved", "hold", "needs_info"].includes(stored.status)) return sample;
        return {
          ...sample,
          status: stored.status,
          reviewerNote: typeof stored.reviewerNote === "string" ? stored.reviewerNote.slice(0, 500) : ""
        };
      });
    } catch (_error) {
      return copySamples();
    }
  }

  function loadEvents() {
    try {
      const saved = JSON.parse(localStorage.getItem(`${STORAGE_KEY}-events`) || "[]");
      return Array.isArray(saved) ? saved.filter((event) => event && typeof event.label === "string").slice(0, 12) : [];
    } catch (_error) {
      return [];
    }
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records.map(({ id, status, reviewerNote: note }) => ({ id, status, reviewerNote: note }))));
      localStorage.setItem(`${STORAGE_KEY}-events`, JSON.stringify(events.slice(0, 12)));
    } catch (_error) {
      showToast("This browser could not save the local demo state.");
    }
  }

  function formatMoney(amount, currency) {
    if (amount === null || amount === undefined) return "Not available";
    try {
      return new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 2 }).format(amount);
    } catch (_error) {
      return `${currency} ${Number(amount).toFixed(2)}`;
    }
  }

  function formatDate(dateString) {
    if (!dateString) return "—";
    const [year, month, day] = dateString.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return new Intl.DateTimeFormat("en", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).format(date);
  }

  function escapeText(value) {
    return String(value ?? "");
  }

  function makeText(tagName, className, text) {
    const node = document.createElement(tagName);
    if (className) node.className = className;
    node.textContent = escapeText(text);
    return node;
  }

  function statusFor(record) {
    if (record.status === "review" && record.exceptions.length > 0) return "exception";
    return record.status;
  }

  function recordMatchesFilter(record) {
    const status = statusFor(record);
    if (activeFilter === "exceptions" && record.exceptions.length === 0) return false;
    if (activeFilter === "review" && !["review", "exception", "needs_info"].includes(status)) return false;
    if (activeFilter === "approved" && status !== "approved") return false;
    if (activeFilter === "hold" && status !== "hold") return false;
    if (activeFilter !== "all" && !["all", "exceptions", "review", "approved", "hold"].includes(activeFilter)) return false;
    if (!searchTerm) return true;
    const searchable = `${record.id} ${record.supplier} ${record.invoiceNumber} ${record.purchaseOrder}`.toLowerCase();
    return searchable.includes(searchTerm);
  }

  function renderStats() {
    const reviewCount = records.filter((record) => ["review", "exception", "needs_info"].includes(statusFor(record))).length;
    const exceptionCount = records.filter((record) => record.exceptions.length > 0 && statusFor(record) !== "approved").length;
    const approvedCount = records.filter((record) => record.status === "approved").length;
    el("statReview").textContent = String(reviewCount);
    el("statExceptions").textContent = String(exceptionCount);
    el("statApproved").textContent = String(approvedCount);
    el("navReviewCount").textContent = String(reviewCount);
    el("exportCount").textContent = String(approvedCount);
    exportButton.disabled = approvedCount === 0;
  }

  function renderQueue() {
    queueBody.replaceChildren();
    const visibleRecords = records.filter(recordMatchesFilter);
    emptyState.hidden = visibleRecords.length > 0;
    el("recordTotal").textContent = `${visibleRecords.length} ${visibleRecords.length === 1 ? "record" : "records"}`;
    el("queueFooterText").textContent = `${visibleRecords.length} synthetic ${visibleRecords.length === 1 ? "record" : "records"} shown`;

    for (const record of visibleRecords) {
      const row = document.createElement("tr");
      if (record.id === selectedId) row.classList.add("selected");
      row.dataset.recordId = record.id;

      const idCell = document.createElement("td");
      const link = makeText("button", "row-link", record.id);
      link.type = "button";
      link.setAttribute("aria-label", `Review document ${record.id} from ${record.supplier}`);
      link.addEventListener("click", () => selectRecord(record.id));
      idCell.append(link);

      const supplierCell = makeText("td", "supplier-cell", record.supplier);
      supplierCell.title = record.supplier;
      const receivedCell = makeText("td", "", formatDate(record.received));
      const amountCell = makeText("td", "amount-cell", formatMoney(record.amount, record.currency));

      const checkCell = document.createElement("td");
      const check = document.createElement("span");
      check.className = "check-mark";
      const checkSymbol = makeText("span", `check-symbol${record.exceptions.length ? " alert" : ""}`, record.exceptions.length ? "!" : "✓");
      checkSymbol.setAttribute("aria-hidden", "true");
      check.append(checkSymbol, makeText("span", "", record.exceptions.length ? `${record.exceptions.length} flagged` : "Clear"));
      checkCell.append(check);

      const statusCell = document.createElement("td");
      const status = makeText("span", `status-pill status-${statusFor(record)}`, STATUS_LABELS[statusFor(record)] || "Needs review");
      statusCell.append(status);

      row.append(idCell, supplierCell, receivedCell, amountCell, checkCell, statusCell);
      row.addEventListener("click", (event) => {
        if (event.target.closest("button")) return;
        selectRecord(record.id);
      });
      queueBody.append(row);
    }
  }

  function renderDetail() {
    const record = records.find((item) => item.id === selectedId);
    const hasRecord = Boolean(record);
    const disabled = !hasRecord;
    const fields = ["detailTitle", "detailSubtitle", "detailStatus", "previewAmount", "sourceCaption", "confidenceLabel", "fieldSupplier", "fieldInvoice", "fieldPurchaseOrder", "fieldDate", "fieldCurrency", "validationCount", "validationSummary", "invoiceAmount", "purchaseOrderAmount"];
    if (!hasRecord) {
      for (const id of fields) {
        const node = el(id);
        if (node) node.textContent = "—";
      }
      el("detailTitle").textContent = "Choose a document";
      el("detailSubtitle").textContent = "Select a row to review its details.";
      el("exceptionList").replaceChildren();
      reviewerNote.value = "";
      draftNote = "";
      approveButton.disabled = true;
      holdButton.disabled = true;
      el("noteRequirement").textContent = "Optional";
      return;
    }

    const status = statusFor(record);
    el("detailTitle").textContent = record.id;
    el("detailSubtitle").textContent = `${record.supplier} · received ${formatDate(record.received)}`;
    const statusNode = el("detailStatus");
    statusNode.textContent = STATUS_LABELS[status] || "Needs review";
    statusNode.className = `status-pill status-${status}`;
    el("previewAmount").textContent = formatMoney(record.amount, record.currency);
    el("sourceCaption").textContent = `Synthetic source record · ${record.id}`;
    el("confidenceLabel").textContent = `${Math.round(record.confidence * 100)}% field confidence`;
    el("fieldSupplier").textContent = record.supplier;
    el("fieldInvoice").textContent = record.invoiceNumber;
    el("fieldPurchaseOrder").textContent = record.purchaseOrder;
    el("fieldDate").textContent = formatDate(record.invoiceDate);
    el("fieldCurrency").textContent = record.currency;
    el("validationCount").textContent = `${record.exceptions.length} ${record.exceptions.length === 1 ? "exception" : "exceptions"}`;
    el("validationSummary").textContent = record.exceptions.length ? "Review these checks before deciding." : "Deterministic checks found no sample exceptions.";
    el("invoiceAmount").textContent = formatMoney(record.amount, record.currency);
    el("purchaseOrderAmount").textContent = formatMoney(record.expectedAmount, record.currency);

    const exceptionList = el("exceptionList");
    exceptionList.replaceChildren();
    for (const exception of record.exceptions) exceptionList.append(makeText("li", "", exception));

    reviewerNote.value = draftNote;
    const needsOverrideNote = record.exceptions.length > 0 && status !== "approved";
    el("noteRequirement").textContent = needsOverrideNote ? "Required for exception override" : "Optional";
    if (status === "approved") {
      el("decisionHint").textContent = "Approved locally for the synthetic CSV queue. No customer system was changed.";
      approveButton.textContent = "Approved for CSV";
      approveButton.disabled = true;
      holdButton.textContent = "Reopen review";
      holdButton.disabled = false;
    } else if (status === "hold") {
      el("decisionHint").textContent = "This sample is on hold. Reopen it when review can continue.";
      approveButton.textContent = "Approve for CSV";
      approveButton.disabled = true;
      holdButton.textContent = "Reopen review";
      holdButton.disabled = false;
    } else {
      el("decisionHint").textContent = needsOverrideNote
        ? "A reviewer note is required before overriding a flagged exception."
        : "Approval adds this synthetic record to the local CSV queue only.";
      approveButton.textContent = needsOverrideNote ? "Approve with note" : "Approve for CSV";
      approveButton.disabled = disabled || (needsOverrideNote && reviewerNote.value.trim().length < 8);
      holdButton.textContent = "Hold";
      holdButton.disabled = disabled;
    }
  }

  function renderActivity() {
    const activityList = el("activityList");
    activityList.replaceChildren();
    el("activityCount").textContent = `${events.length} ${events.length === 1 ? "event" : "events"}`;
    if (events.length === 0) {
      const empty = makeText("li", "activity-empty", "Actions taken in this demo will appear here.");
      activityList.append(empty);
      return;
    }
    for (const event of events.slice(0, 5)) {
      const item = document.createElement("li");
      const copy = document.createElement("div");
      copy.append(makeText("strong", "", event.label));
      const time = document.createElement("time");
      time.dateTime = event.time;
      time.textContent = formatActivityTime(event.time);
      copy.append(time);
      if (event.note) copy.append(makeText("span", "activity-note", event.note));
      item.append(copy);
      activityList.append(item);
    }
  }

  function formatActivityTime(timeString) {
    const date = new Date(timeString);
    if (Number.isNaN(date.getTime())) return "Local demo event";
    return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(date);
  }

  function render() {
    renderStats();
    renderQueue();
    renderDetail();
    renderActivity();
    persist();
  }

  function selectRecord(id) {
    selectedId = id;
    draftNote = records.find((record) => record.id === id)?.reviewerNote ?? "";
    renderQueue();
    renderDetail();
  }

  function addEvent(label, note = "") {
    events.unshift({ label, note: note.slice(0, 120), time: new Date().toISOString() });
    events = events.slice(0, 12);
  }

  function setStatus(status, label) {
    const record = records.find((item) => item.id === selectedId);
    if (!record) return;
    const note = reviewerNote.value.trim();
    if (status === "approved" && record.exceptions.length > 0 && note.length < 8) {
      showToast("Add a short reviewer note before overriding an exception.");
      reviewerNote.focus();
      return;
    }
    record.status = status;
    record.reviewerNote = note;
    draftNote = note;
    addEvent(`${label} · ${record.id}`, note);
    render();
    showToast(`${label} · ${record.id}`);
  }

  function exportApproved() {
    const approved = records.filter((record) => record.status === "approved");
    if (approved.length === 0) return;
    const columns = ["document_id", "supplier", "invoice_number", "purchase_order", "invoice_date", "currency", "amount", "review_status", "reviewer_note"];
    const escapeCsv = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
    const protectSpreadsheetFormula = (value) => {
      const text = String(value ?? "");
      // CSV quoting alone does not stop spreadsheet apps from evaluating formulas.
      return /^\s*[=+\-@]/u.test(text) ? `'${text}` : text;
    };
    const lines = [columns.map(escapeCsv).join(",")];
    for (const record of approved) {
      const values = [record.id, record.supplier, record.invoiceNumber, record.purchaseOrder, record.invoiceDate, record.currency, record.amount.toFixed(2), "approved_for_demo_export", protectSpreadsheetFormula(record.reviewerNote)];
      lines.push(values.map(escapeCsv).join(","));
    }
    const blob = new Blob(["\uFEFF", lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "rosaire-approved-synthetic-records.csv";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    addEvent(`Created local CSV · ${approved.length} ${approved.length === 1 ? "record" : "records"}`);
    render();
    showToast("Synthetic CSV downloaded to this device.");
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("visible"), 2800);
  }

  document.querySelectorAll("[data-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      activeFilter = button.dataset.filter;
      document.querySelectorAll("[data-filter]").forEach((item) => {
        const selected = item === button;
        item.classList.toggle("selected", selected);
        item.setAttribute("aria-pressed", String(selected));
      });
      renderQueue();
    });
  });

  searchInput.addEventListener("input", () => {
    searchTerm = searchInput.value.trim().toLowerCase();
    renderQueue();
  });
  reviewerNote.addEventListener("input", () => {
    draftNote = reviewerNote.value;
    renderDetail();
  });
  approveButton.addEventListener("click", () => setStatus("approved", "Approved for local CSV"));
  holdButton.addEventListener("click", () => {
    const record = records.find((item) => item.id === selectedId);
    if (!record) return;
    if (record.status === "hold" || record.status === "approved") setStatus(record.exceptions.length ? "exception" : "review", "Reopened for review");
    else setStatus("hold", "Placed on hold");
  });
  exportButton.addEventListener("click", exportApproved);
  el("resetButton").addEventListener("click", () => {
    const confirmed = window.confirm("Reset all local demo decisions and restore the synthetic sample queue?");
    if (!confirmed) return;
    records = copySamples();
    events = [];
    selectedId = records[0]?.id ?? null;
    draftNote = records.find((record) => record.id === selectedId)?.reviewerNote ?? "";
    activeFilter = "all";
    searchTerm = "";
    searchInput.value = "";
    document.querySelectorAll("[data-filter]").forEach((button) => {
      const selected = button.dataset.filter === "all";
      button.classList.toggle("selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
    render();
    showToast("Synthetic sample queue restored.");
  });

  render();
})();
