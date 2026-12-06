/* Email templates and sending */
const SYSTEM_FOOTER = `This is a system-generated email. If you need anything, please contact Kartheek Photography at +91 8374967795 or kartheekphotography.kp@gmail.com.`;
const INSTAGRAM_HANDLE = "@kartheek__photography";
const FROM_EMAIL = "Kartheek Photography <enquiries@kartheekphotography.com>";
const REPLY_TO = "kartheekphotography.kp@gmail.com";

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);
}

function inr(n) {
  const str = String(Math.abs(Math.round(Number(n) || 0)));
  const rest = str.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return (rest ? rest + "," : "") + str.slice(-3);
}

function wrapEmail({ preheader, header, intro, body, footer, darkHeader = true }) {
  const headerBg = darkHeader ? "#1F1B18" : "#F4EFE8";
  const headerColor = darkHeader ? "#C9A46A" : "#2B2622";
  const headerTitleColor = darkHeader ? "#FFFFFF" : "#2B2622";
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light" />
</head>
<body style="margin:0;padding:0;background:#f4efe8;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeHtml(preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4efe8;padding:32px 12px;">
    <tr><td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0"
           style="max-width:600px;width:100%;background:#ffffff;border-radius:12px;overflow:hidden;font-family:Georgia,'Times New Roman',serif;">
        <!-- Header -->
        <tr>
          <td align="center" style="background:${headerBg};padding:36px 24px 30px;">
            <div style="font-family:Arial,sans-serif;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:${headerColor};">
              Kartheek Photography
            </div>
            <div style="width:40px;height:1px;background:${headerColor};margin:16px auto;"></div>
            <div style="font-size:26px;line-height:1.3;color:${headerTitleColor};">${escapeHtml(header)}</div>
          </td>
        </tr>
        <!-- Intro -->
        <tr>
          <td style="padding:32px 36px 8px;font-family:Arial,sans-serif;">
            <p style="margin:0;font-size:15px;line-height:1.6;color:#5A524A;">${intro}</p>
          </td>
        </tr>
        <!-- Body -->
        <tr>
          <td style="padding:8px 36px 24px;font-family:Arial,sans-serif;">${body}</td>
        </tr>
        <!-- Footer -->
        <tr>
          <td align="center" style="background:#FAF7F2;padding:20px 24px;font-family:Arial,sans-serif;font-size:12px;color:#9A8F80;">
            ${escapeHtml(SYSTEM_FOOTER)}<br>${escapeHtml(INSTAGRAM_HANDLE)}
          </td>
        </tr>
      </table>
    </td></tr></table>
</body></html>`;
}

function plainTextFallback({ header, intro, body }) {
  return `${header}\n\n${intro}\n\n${body}\n\n${SYSTEM_FOOTER}\n${INSTAGRAM_HANDLE}`;
}

function buildQuotationTable(lines) {
  return lines.slice(0, 40).map((line) => `
    <tr>
      <td style="padding:10px 0;border-bottom:1px solid #EEE6DA;vertical-align:top;font-size:15px;color:#2B2622;">
        ${escapeHtml(line.name)}
      </td>
      <td style="padding:10px 0;border-bottom:1px solid #EEE6DA;vertical-align:top;text-align:right;font-size:15px;color:#2B2622;white-space:nowrap;">
        &#8377; ${inr(line.amount)}
      </td>
    </tr>`).join("");
}

function buildInvoiceTable(totalAmount, paidAmount, amountDue, discountAmount) {
  let rows = `
    <tr>
      <td style="padding:12px 0;border-bottom:1px solid #EEE6DA;font-size:15px;color:#2B2622;">Total Amount</td>
      <td style="padding:12px 0;border-bottom:1px solid #EEE6DA;text-align:right;font-size:15px;color:#2B2622;">&#8377; ${inr(totalAmount)}</td>
    </tr>`;
  if (discountAmount > 0) {
    rows += `
    <tr>
      <td style="padding:12px 0;border-bottom:1px solid #EEE6DA;font-size:15px;color:#2B2622;">Discount</td>
      <td style="padding:12px 0;border-bottom:1px solid #EEE6DA;text-align:right;font-size:15px;color:#2B2622;">&#8377; ${inr(discountAmount)}</td>
    </tr>`;
  }
  rows += `
    <tr>
      <td style="padding:12px 0;border-bottom:1px solid #EEE6DA;font-size:15px;color:#2B2622;">Paid Amount</td>
      <td style="padding:12px 0;border-bottom:1px solid #EEE6DA;text-align:right;font-size:15px;color:#2B2622;">&#8377; ${inr(paidAmount)}</td>
    </tr>
    <tr>
      <td style="padding:12px 0;font-size:15px;font-weight:bold;color:#2B2622;">Amount Due</td>
      <td style="padding:12px 0;text-align:right;font-size:15px;font-weight:bold;color:#2B2622;">&#8377; ${inr(amountDue)}</td>
    </tr>`;
  return rows;
}

export async function sendEmail(env, { to, subject, html, text, attachments = [], headers = {}, kind, relatedType, relatedId }) {
  const payload = {
    from: FROM_EMAIL,
    to: Array.isArray(to) ? to : [to],
    subject,
    html,
    text,
    headers: { ...headers, "X-CRM-Kind": kind },
    attachments,
  };
  if (REPLY_TO) payload.reply_to = REPLY_TO;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const result = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Resend rejected: ${JSON.stringify(result)}`);

  await env.DB.prepare(
    `INSERT INTO email_log (to_email, kind, subject, related_type, related_id, resend_id, status, error)
     VALUES (?, ?, ?, ?, ?, ?, 'sent', NULL)`
  ).bind(to, kind, subject, relatedType, relatedId, result.id).run();

  return result.id;
}

export async function logFailedEmail(env, { to, kind, subject, relatedType, relatedId, error }) {
  await env.DB.prepare(
    `INSERT INTO email_log (to_email, kind, subject, related_type, related_id, resend_id, status, error)
     VALUES (?, ?, ?, ?, ?, NULL, 'failed', ?)`
  ).bind(to, kind, subject, relatedType, relatedId, error).run();
}

export {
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
};