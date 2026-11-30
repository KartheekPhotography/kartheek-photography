import { onRequestDelete as __api_crm_leads__sessionId__js_onRequestDelete } from "D:\\Application\\kartheek-photography\\functions\\api\\crm\\leads\\[sessionId].js"
import { onRequestPatch as __api_crm_leads__sessionId__js_onRequestPatch } from "D:\\Application\\kartheek-photography\\functions\\api\\crm\\leads\\[sessionId].js"
import { onRequestPost as __api_auth_logout_js_onRequestPost } from "D:\\Application\\kartheek-photography\\functions\\api\\auth\\logout.js"
import { onRequestGet as __api_auth_me_js_onRequestGet } from "D:\\Application\\kartheek-photography\\functions\\api\\auth\\me.js"
import { onRequestPost as __api_auth_request_otp_js_onRequestPost } from "D:\\Application\\kartheek-photography\\functions\\api\\auth\\request-otp.js"
import { onRequestPost as __api_auth_verify_otp_js_onRequestPost } from "D:\\Application\\kartheek-photography\\functions\\api\\auth\\verify-otp.js"
import { onRequestGet as __api_crm_dashboard_js_onRequestGet } from "D:\\Application\\kartheek-photography\\functions\\api\\crm\\dashboard.js"
import { onRequestDelete as __api_crm_leads_js_onRequestDelete } from "D:\\Application\\kartheek-photography\\functions\\api\\crm\\leads.js"
import { onRequestGet as __api_crm_leads_js_onRequestGet } from "D:\\Application\\kartheek-photography\\functions\\api\\crm\\leads.js"
import { onRequestPatch as __api_crm_leads_js_onRequestPatch } from "D:\\Application\\kartheek-photography\\functions\\api\\crm\\leads.js"
import { onRequestGet as __api_crm_workspace_js_onRequestGet } from "D:\\Application\\kartheek-photography\\functions\\api\\crm\\workspace.js"
import { onRequest as __api_crm___path___js_onRequest } from "D:\\Application\\kartheek-photography\\functions\\api\\crm\\[[path]].js"
import { onRequestGet as __api_crm_sync_js_onRequestGet } from "D:\\Application\\kartheek-photography\\functions\\api\\crm-sync.js"
import { onRequestPost as __api_enquiry_js_onRequestPost } from "D:\\Application\\kartheek-photography\\functions\\api\\enquiry.js"
import { onRequestPost as __api_quote_js_onRequestPost } from "D:\\Application\\kartheek-photography\\functions\\api\\quote.js"
import { onRequestPut as __api_quote_pdf_js_onRequestPut } from "D:\\Application\\kartheek-photography\\functions\\api\\quote-pdf.js"
import { onRequest as ___middleware_js_onRequest } from "D:\\Application\\kartheek-photography\\functions\\_middleware.js"

export const routes = [
    {
      routePath: "/api/crm/leads/:sessionId",
      mountPath: "/api/crm/leads",
      method: "DELETE",
      middlewares: [],
      modules: [__api_crm_leads__sessionId__js_onRequestDelete],
    },
  {
      routePath: "/api/crm/leads/:sessionId",
      mountPath: "/api/crm/leads",
      method: "PATCH",
      middlewares: [],
      modules: [__api_crm_leads__sessionId__js_onRequestPatch],
    },
  {
      routePath: "/api/auth/logout",
      mountPath: "/api/auth",
      method: "POST",
      middlewares: [],
      modules: [__api_auth_logout_js_onRequestPost],
    },
  {
      routePath: "/api/auth/me",
      mountPath: "/api/auth",
      method: "GET",
      middlewares: [],
      modules: [__api_auth_me_js_onRequestGet],
    },
  {
      routePath: "/api/auth/request-otp",
      mountPath: "/api/auth",
      method: "POST",
      middlewares: [],
      modules: [__api_auth_request_otp_js_onRequestPost],
    },
  {
      routePath: "/api/auth/verify-otp",
      mountPath: "/api/auth",
      method: "POST",
      middlewares: [],
      modules: [__api_auth_verify_otp_js_onRequestPost],
    },
  {
      routePath: "/api/crm/dashboard",
      mountPath: "/api/crm",
      method: "GET",
      middlewares: [],
      modules: [__api_crm_dashboard_js_onRequestGet],
    },
  {
      routePath: "/api/crm/leads",
      mountPath: "/api/crm",
      method: "DELETE",
      middlewares: [],
      modules: [__api_crm_leads_js_onRequestDelete],
    },
  {
      routePath: "/api/crm/leads",
      mountPath: "/api/crm",
      method: "GET",
      middlewares: [],
      modules: [__api_crm_leads_js_onRequestGet],
    },
  {
      routePath: "/api/crm/leads",
      mountPath: "/api/crm",
      method: "PATCH",
      middlewares: [],
      modules: [__api_crm_leads_js_onRequestPatch],
    },
  {
      routePath: "/api/crm/workspace",
      mountPath: "/api/crm",
      method: "GET",
      middlewares: [],
      modules: [__api_crm_workspace_js_onRequestGet],
    },
  {
      routePath: "/api/crm/:path*",
      mountPath: "/api/crm",
      method: "",
      middlewares: [],
      modules: [__api_crm___path___js_onRequest],
    },
  {
      routePath: "/api/crm-sync",
      mountPath: "/api",
      method: "GET",
      middlewares: [],
      modules: [__api_crm_sync_js_onRequestGet],
    },
  {
      routePath: "/api/enquiry",
      mountPath: "/api",
      method: "POST",
      middlewares: [],
      modules: [__api_enquiry_js_onRequestPost],
    },
  {
      routePath: "/api/quote",
      mountPath: "/api",
      method: "POST",
      middlewares: [],
      modules: [__api_quote_js_onRequestPost],
    },
  {
      routePath: "/api/quote-pdf",
      mountPath: "/api",
      method: "PUT",
      middlewares: [],
      modules: [__api_quote_pdf_js_onRequestPut],
    },
  {
      routePath: "/",
      mountPath: "/",
      method: "",
      middlewares: [___middleware_js_onRequest],
      modules: [],
    },
  ]