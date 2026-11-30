/* Catch-all for the CRM API: bookings, clients, quotations, invoices, emails, settings, overview.
   Specific files in this folder (dashboard, leads, workspace) keep working exactly as before. */
import { handle } from "../../_lib/crm-api.js";
export const onRequest = handle;
