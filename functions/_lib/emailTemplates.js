/* CRM email templates */
import {
  wrapEmail,
  plainTextFallback,
  buildQuotationTable,
  buildInvoiceTable,
  inr,
  escapeHtml,
  SYSTEM_FOOTER,
  INSTAGRAM_HANDLE,
  FROM_EMAIL,
  REPLY_TO,
} from "./email.js";


/* Payment details come from CRM settings (Settings page). Nothing is hard-coded. */
function paymentBlock(payment = {}) {
  const upi = String(payment.upi_id || "").trim(), bank = String(payment.bank_details || "").trim(), note = String(payment.payment_note || "").trim();
  const htmlParts = [], textParts = [];
  if (upi) { htmlParts.push(`UPI: <a href="upi://pay?pa=${encodeURIComponent(upi)}" style="color:#C9A46A;">${escapeHtml(upi)}</a>`); textParts.push(`UPI: ${upi}`); }
  const pp = String(payment.phonepe || "").replace(/\D/g, ""); if (pp.length === 10) { const f = pp.slice(0, 5) + " " + pp.slice(5); htmlParts.push(`PhonePe / GPay: ${f}`); textParts.push(`PhonePe / GPay: ${f}`); }
  if (bank) { htmlParts.push(`Bank transfer:<br>${escapeHtml(bank).replace(/\n/g, "<br>")}`); textParts.push(`Bank transfer:\n${bank}`); }
  if (note) { htmlParts.push(escapeHtml(note)); textParts.push(note); }
  if (!htmlParts.length) { htmlParts.push("To pay, please contact us at +91 8374967795."); textParts.push("To pay, please contact us at +91 8374967795."); }
  return {
    html: `<p style="margin-top:24px;font-size:14px;color:#5A524A;">Payment details:<br>${htmlParts.join("<br>")}</p>`,
    text: `Payment details:\n${textParts.join("\n")}`,
  };
}

/* 1. Login OTP email (to owner) */
export function otpEmail(code) {
  const html = wrapEmail({
    preheader: "Your CRM login code",
    header: "CRM Login Code",
    intro: "Here is your 6-digit login code for the Kartheek Photography CRM. It expires in 10 minutes.",
    body: `
      <div style="text-align:center;margin:24px 0;">
        <span style="font-size:32px;letter-spacing:8px;font-family:Georgia,serif;color:#2B2622;font-weight:bold;">${escapeHtml(code)}</span>
      </div>
      <p style="margin:16px 0 0;font-size:13px;color:#81766A;">If you did not request this code, please ignore this email.</p>
    `,
    footer: "",
  });
  const text = plainTextFallback({
    header: "CRM Login Code",
    intro: "Here is your 6-digit login code for the Kartheek Photography CRM. It expires in 10 minutes.",
    body: `Code: ${code}\n\nIf you did not request this code, please ignore this email.`,
  });
  return { subject: "Your CRM login code", html, text };
}

/* 2. Quotation email (to customer) */
export function quotationEmail({ clientName, quote, discount, pdfFilename }) {
  const hasDiscount = discount && discount.amount > 0;
  const subtotal = quote.lines.reduce((s, l) => s + l.amount, 0);
  const total = quote.total;

  const html = wrapEmail({
    preheader: `Your quotation from Kartheek Photography – ₹${inr(total)}`,
    header: "Your Quotation",
    intro: `Dear ${escapeHtml(clientName)},<br><br>Thank you for your interest in Kartheek Photography. Please find your quotation attached as a PDF.`,
    body: `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        ${buildQuotationTable(quote.lines)}
      </table>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:14px;background:#FAF7F2;border-radius:8px;">
        <tr>
          <td style="padding:14px 16px;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:#9A6B2F;font-weight:bold;">Subtotal</td>
          <td style="padding:14px 16px;text-align:right;font-size:20px;font-weight:bold;color:#2B2622;">&#8377;${inr(subtotal)}</td>
        </tr>
        ${hasDiscount ? `
        <tr>
          <td style="padding:14px 16px;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:#9A6B2F;font-weight:bold;">Discount (${escapeHtml(discount.type === "percent" ? discount.value + "%" : "₹" + inr(discount.value))})</td>
          <td style="padding:14px 16px;text-align:right;font-size:20px;font-weight:bold;color:#2B2622;">-&#8377;${inr(discount.amount)}</td>
        </tr>` : ""}
        <tr>
          <td style="padding:14px 16px;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:#9A6B2F;font-weight:bold;">Total</td>
          <td style="padding:14px 16px;text-align:right;font-size:20px;font-weight:bold;color:#2B2622;">&#8377;${inr(total)}</td>
        </tr>
      </table>
      ${quote.installments ? `<p style="margin:10px 0 0;font-size:13px;color:#9A8F80;">Payable in ${escapeHtml(quote.installments)} installments.</p>` : ""}
      <p style="margin-top:24px;font-size:14px;color:#5A524A;">To proceed, simply reply to this email or contact us on WhatsApp at <a href="https://wa.me/918374967795" style="color:#C9A46A;">+91 8374967795</a>.</p>
    `,
    footer: "",
  });
  const text = plainTextFallback({
    header: "Your Quotation",
    intro: `Dear ${clientName},\n\nThank you for your interest in Kartheek Photography. Please find your quotation attached as a PDF.`,
    body: quote.lines.map(l => `${l.name}: ₹${inr(l.amount)}`).join("\n") +
      `\n\nSubtotal: ₹${inr(subtotal)}` +
      (hasDiscount ? `\nDiscount: -₹${inr(discount.amount)}` : "") +
      `\nTotal: ₹${inr(total)}` +
      (quote.installments ? `\nPayable in ${quote.installments} installments.` : "") +
      `\n\nTo proceed, simply reply to this email or contact us on WhatsApp at +91 8374967795.`,
  });
  return { subject: `Your quotation from Kartheek Photography – ₹${inr(total)}`, html, text };
}

/* 3. Invoice email (to customer) */
export function invoiceEmail({ clientName, invoice, pdfFilename, payment }) {
  const pay = paymentBlock(payment);
  const html = wrapEmail({
    preheader: `Invoice ${invoice.number} from Kartheek Photography – ₹${inr(invoice.invoice_amount)}`,
    header: `Invoice ${invoice.number}`,
    intro: `Dear ${escapeHtml(clientName)},<br><br>Please find your invoice attached as a PDF.`,
    body: `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        ${buildInvoiceTable(invoice.total_amount, invoice.paid_amount, invoice.amount_due, invoice.discount_amount)}
      </table>
      <p style="margin-top:16px;font-size:13px;color:#81766A;">
        Event: ${escapeHtml(invoice.event_label)}<br>
        Invoice date: ${escapeHtml(invoice.issued_on)}<br>
        Due date: ${escapeHtml(invoice.due_date || "On receipt")}
      </p>
      ${pay.html}
      <p style="margin-top:16px;font-size:14px;color:#5A524A;">If you have any questions, please contact us at +91 8374967795 or kartheekphotography.kp@gmail.com.</p>
    `,
    footer: "",
  });
  const text = plainTextFallback({
    header: `Invoice ${invoice.number}`,
    intro: `Dear ${clientName},\n\nPlease find your invoice attached as a PDF.`,
    body: `Total Amount: ₹${inr(invoice.total_amount)}` +
      (invoice.discount_amount > 0 ? `\nDiscount: ₹${inr(invoice.discount_amount)}` : "") +
      `\nPaid Amount: ₹${inr(invoice.paid_amount)}` +
      `\nAmount Due: ₹${inr(invoice.amount_due)}` +
      `\n\nEvent: ${invoice.event_label}` +
      `\nInvoice date: ${invoice.issued_on}` +
      `\nDue date: ${invoice.due_date || "On receipt"}` +
      `\n\n${pay.text}` +
      `\n\nIf you have any questions, please contact us at +91 8374967795 or kartheekphotography.kp@gmail.com.`,
  });
  return { subject: `Invoice ${invoice.number} from Kartheek Photography – ₹${inr(invoice.invoice_amount)}`, html, text };
}

/* Term sheet email (to customer) */
export function termSheetEmail({ clientName, eventLabel, total, stages, pdfFilename }) {
  const rows = stages.map((st) => `<tr><td style="padding:8px 0;border-bottom:1px solid #E7E0D6;font-size:14px;color:#2B2622;">${escapeHtml(st.title)}</td><td style="padding:8px 0;border-bottom:1px solid #E7E0D6;font-size:14px;color:#2B2622;text-align:right;white-space:nowrap;">₹${inr(st.amount)}</td></tr>`).join("");
  const html = wrapEmail({
    preheader: `Payment schedule and terms for your ${eventLabel} – Kartheek Photography`,
    header: "Payment Schedule & Terms",
    intro: `Dear ${escapeHtml(clientName)},<br><br>Please find the payment schedule and terms for your ${escapeHtml(eventLabel)} attached as a PDF. A summary is below.`,
    body: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}<tr><td style="padding:10px 0;font-size:14px;font-weight:bold;color:#2B2622;">Total</td><td style="padding:10px 0;font-size:14px;font-weight:bold;color:#2B2622;text-align:right;">₹${inr(total)}</td></tr></table>
      <p style="margin-top:16px;font-size:14px;color:#5A524A;">If you have any questions, please contact us at +91 8374967795 or kartheekphotography.kp@gmail.com.</p>`,
    footer: "",
  });
  const text = plainTextFallback({
    header: "Payment Schedule & Terms",
    intro: `Dear ${clientName},\n\nPlease find the payment schedule and terms for your ${eventLabel} attached as a PDF.`,
    body: stages.map((st) => `${st.title}: ₹${inr(st.amount)}`).join("\n") + `\nTotal: ₹${inr(total)}\n\nIf you have any questions, please contact us at +91 8374967795 or kartheekphotography.kp@gmail.com.`,
  });
  return { subject: `Payment schedule & terms – ${eventLabel} – Kartheek Photography`, html, text };
}

/* 4. Payment reminder email (to customer) */
export function paymentReminderEmail({ clientName, eventLabel, milestoneLabel, amountDue, dueDate, balance, invoiceNumber, payment }) {
  const pay = paymentBlock(payment);
  const html = wrapEmail({
    preheader: `Payment reminder: ₹${inr(amountDue)} due for ${eventLabel}`,
    header: "Payment Reminder",
    intro: `Dear ${escapeHtml(clientName)},<br><br>This is a friendly reminder about an upcoming payment for your ${escapeHtml(eventLabel)}.`,
    body: `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:16px;">
        <tr>
          <td style="padding:12px 0;border-bottom:1px solid #EEE6DA;font-size:15px;color:#2B2622;">Event</td>
          <td style="padding:12px 0;border-bottom:1px solid #EEE6DA;text-align:right;font-size:15px;color:#2B2622;">${escapeHtml(eventLabel)}</td>
        </tr>
        <tr>
          <td style="padding:12px 0;border-bottom:1px solid #EEE6DA;font-size:15px;color:#2B2622;">Milestone</td>
          <td style="padding:12px 0;border-bottom:1px solid #EEE6DA;text-align:right;font-size:15px;color:#2B2622;">${escapeHtml(milestoneLabel)}</td>
        </tr>
        <tr>
          <td style="padding:12px 0;border-bottom:1px solid #EEE6DA;font-size:15px;color:#2B2622;">Amount Due</td>
          <td style="padding:12px 0;border-bottom:1px solid #EEE6DA;text-align:right;font-size:15px;font-weight:bold;color:#2B2622;">&#8377; ${inr(amountDue)}</td>
        </tr>
        <tr>
          <td style="padding:12px 0;border-bottom:1px solid #EEE6DA;font-size:15px;color:#2B2622;">Due Date</td>
          <td style="padding:12px 0;border-bottom:1px solid #EEE6DA;text-align:right;font-size:15px;color:#2B2622;">${escapeHtml(dueDate)}</td>
        </tr>
        <tr>
          <td style="padding:12px 0;font-size:15px;color:#2B2622;">Outstanding Balance</td>
          <td style="padding:12px 0;text-align:right;font-size:15px;font-weight:bold;color:#2B2622;">&#8377; ${inr(balance)}</td>
        </tr>
      </table>
      ${invoiceNumber ? `<p style="font-size:13px;color:#81766A;">Invoice reference: ${escapeHtml(invoiceNumber)}</p>` : ""}
      ${pay.html}
      <p style="margin-top:16px;font-size:14px;color:#5A524A;">If you've already made this payment, please ignore this reminder. For any questions, contact us at +91 8374967795.</p>
    `,
    footer: "",
  });
  const text = plainTextFallback({
    header: "Payment Reminder",
    intro: `Dear ${clientName},\n\nThis is a friendly reminder about an upcoming payment for your ${eventLabel}.`,
    body: `Event: ${eventLabel}\nMilestone: ${milestoneLabel}\nAmount Due: ₹${inr(amountDue)}\nDue Date: ${dueDate}\nOutstanding Balance: ₹${inr(balance)}` +
      (invoiceNumber ? `\nInvoice reference: ${invoiceNumber}` : "") +
      `\n\n${pay.text}` +
      `\n\nIf you've already made this payment, please ignore this reminder. For any questions, contact us at +91 8374967795.`,
  });
  return { subject: `Payment reminder: ₹${inr(amountDue)} due for ${eventLabel}`, html, text };
}

/* 5. Google Drive link email (to customer) */
export function driveLinkEmail({ clientName, eventLabel, links, note }) {
  const linksHtml = links.map(l => `<li><a href="${escapeHtml(l)}" style="color:#C9A46A;">${escapeHtml(l)}</a></li>`).join("");
  const html = wrapEmail({
    preheader: `Your deliverables from Kartheek Photography – ${eventLabel}`,
    header: "Your Deliverables Are Ready",
    intro: `Dear ${escapeHtml(clientName)},<br><br>Your ${escapeHtml(eventLabel)} deliverables are ready. You can access them via the links below:`,
    body: `
      <ul style="margin:16px 0;padding-left:20px;font-size:15px;line-height:1.8;color:#2B2622;">${linksHtml}</ul>
      ${note ? `<p style="margin-top:16px;font-size:14px;color:#5A524A;"><strong>Note from Kartheek Photography:</strong><br>${escapeHtml(note)}</p>` : ""}
      <p style="margin-top:24px;font-size:14px;color:#5A524A;">If you have any issues accessing the files, please contact us at +91 8374967795.</p>
    `,
    footer: "",
  });
  const text = plainTextFallback({
    header: "Your Deliverables Are Ready",
    intro: `Dear ${clientName},\n\nYour ${eventLabel} deliverables are ready. You can access them via the links below:`,
    body: links.map(l => `- ${l}`).join("\n") +
      (note ? `\n\nNote from Kartheek Photography:\n${note}` : "") +
      `\n\nIf you have any issues accessing the files, please contact us at +91 8374967795.`,
  });
  return { subject: `Your deliverables from Kartheek Photography – ${eventLabel}`, html, text };
}

/* 6. Owner notification email (existing, updated with email) */
export function ownerNotificationEmail({ type, clientName, quote, sessionId, quoteId, revision, customerEmail }) {
  const isFinal = type === "final";
  const emailHeading = isFinal ? "Final Quotation" : "New Quotation";
  const emailIntro = isFinal
    ? `The customer has explicitly submitted their latest quotation. The final PDF is attached.`
    : `just built a quotation on your website. Their details and the quotation are below, and the PDF is attached.`;

  const rows = `
    <tr><td style="padding:14px 0;border-bottom:1px solid #EEE6DA;vertical-align:top;width:34%;font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#9A8F80;">Name</td><td style="padding:14px 0 14px 12px;border-bottom:1px solid #EEE6DA;vertical-align:top;font-size:15px;line-height:1.5;color:#2B2622;">${escapeHtml(clientName)}</td></tr>
    <tr><td style="padding:14px 0;border-bottom:1px solid #EEE6DA;vertical-align:top;width:34%;font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#9A8F80;">Phone</td><td style="padding:14px 0 14px 12px;border-bottom:1px solid #EEE6DA;vertical-align:top;font-size:15px;line-height:1.5;color:#2B2622;"><a href="tel:+91${escapeHtml(quote.client?.phone || "")}" style="color:#9A6B2F;text-decoration:none;">${escapeHtml(quote.client?.phone || "")}</a></td></tr>
    <tr><td style="padding:14px 0;border-bottom:1px solid #EEE6DA;vertical-align:top;width:34%;font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#9A8F80;">Email</td><td style="padding:14px 0 14px 12px;border-bottom:1px solid #EEE6DA;vertical-align:top;font-size:15px;line-height:1.5;color:#2B2622;"><a href="mailto:${escapeHtml(customerEmail || "")}" style="color:#9A6B2F;text-decoration:none;">${escapeHtml(customerEmail || "Not provided")}</a></td></tr>
    <tr><td style="padding:14px 0;border-bottom:1px solid #EEE6DA;vertical-align:top;width:34%;font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#9A8F80;">City</td><td style="padding:14px 0 14px 12px;border-bottom:1px solid #EEE6DA;vertical-align:top;font-size:15px;line-height:1.5;color:#2B2622;">${escapeHtml(quote.client?.city || "")}</td></tr>
    <tr><td style="padding:14px 0;border-bottom:1px solid #EEE6DA;vertical-align:top;width:34%;font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#9A8F80;">Event Date</td><td style="padding:14px 0 14px 12px;border-bottom:1px solid #EEE6DA;vertical-align:top;font-size:15px;line-height:1.5;color:#2B2622;">${escapeHtml(quote.client?.eventDate || "")}</td></tr>
    ${quote.client?.comments ? `<tr><td style="padding:14px 0;border-bottom:1px solid #EEE6DA;vertical-align:top;width:34%;font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#9A8F80;">Comments</td><td style="padding:14px 0 14px 12px;border-bottom:1px solid #EEE6DA;vertical-align:top;font-size:15px;line-height:1.5;color:#2B2622;">${escapeHtml(quote.client?.comments)}</td></tr>` : ""}
  `;

  const quoteRows = quote.lines.slice(0, 40).map((line) => `
    <tr>
      <td style="padding:10px 0;border-bottom:1px solid #EEE6DA;vertical-align:top;font-size:15px;color:#2B2622;">${escapeHtml(line.name)}</td>
      <td style="padding:10px 0;border-bottom:1px solid #EEE6DA;vertical-align:top;text-align:right;font-size:15px;color:#2B2622;white-space:nowrap;">&#8377; ${inr(line.amount)}</td>
    </tr>`).join("");

  const html = wrapEmail({
    preheader: `${clientName} ${emailHeading.toLowerCase()} – ₹${inr(quote.total)}`,
    header: emailHeading,
    intro: `<strong style="color:#2B2622;">${escapeHtml(clientName)}</strong> ${emailIntro}`,
    body: `
      <p style="margin:14px 0 0;padding:12px 14px;background:#FAF7F2;border-radius:8px;font-size:12px;line-height:1.8;color:#81766A;">
        <strong>Session reference:</strong> ${escapeHtml(sessionId || "Unavailable")}<br>
        <strong>Quote reference:</strong> ${escapeHtml(quoteId || "Unavailable")}<br>
        <strong>Revision:</strong> ${revision}
      </p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table>
      <div style="font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#9A8F80;padding:16px 0 6px;border-bottom:1px solid #EEE6DA;">Quotation (PDF attached)</div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${quoteRows}</table>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:14px;background:#FAF7F2;border-radius:8px;">
        <tr>
          <td style="padding:14px 16px;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:#9A6B2F;font-weight:bold;">Total</td>
          <td style="padding:14px 16px;text-align:right;font-size:20px;font-weight:bold;color:#2B2622;">&#8377;${inr(quote.total)}</td>
        </tr>
      </table>
      ${quote.installments ? `<p style="margin:10px 0 0;font-size:13px;color:#9A8F80;">Wedding payable in ${escapeHtml(quote.installments)} installments.</p>` : ""}
      ${customerEmail ? `
      <tr>
        <td align="center" style="padding:0 36px 36px;">
          <a href="mailto:${escapeHtml(customerEmail)}?subject=${encodeURIComponent("Re: Your wedding photography enquiry")}"
             style="display:inline-block;background:#C9A46A;color:#1F1B18;text-decoration:none;font-family:Arial,sans-serif;font-size:14px;font-weight:bold;letter-spacing:.5px;padding:14px 32px;border-radius:999px;">
            Reply to ${escapeHtml(clientName)}
          </a>
        </td>
      </tr>` : ""}
    `,
    footer: "",
  });
  const text = plainTextFallback({
    header: emailHeading,
    intro: `${clientName} ${emailIntro}`,
    body: `Session: ${sessionId}\nQuote: ${quoteId}\nRevision: ${revision}\nName: ${clientName}\nPhone: ${quote.client?.phone}\nEmail: ${customerEmail || "Not provided"}\nCity: ${quote.client?.city}\nEvent Date: ${quote.client?.eventDate}\n\nQuotation:\n${quote.lines.map(l => `${l.name}: ₹${inr(l.amount)}`).join("\n")}\n\nTotal: ₹${inr(quote.total)}` +
      (quote.installments ? `\nInstallments: ${quote.installments}` : ""),
  });
  return { subject: `${isFinal ? "Quotation Submitted" : "New Quotation"} - ${clientName.replace(/[\r\n]+/g, " ")} - ₹${inr(quote.total)}`, html, text };
}