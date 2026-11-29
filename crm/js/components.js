/* =========================================================
   CRM UI COMPONENTS
   Reusable component rendering functions
   ========================================================= */

import { escapeHtml, formatINR, formatDate } from './utils.js';

export const Components = {
  // Empty state
  emptyState(title, message, action) {
    return `
      <div class="empty-state" style="text-align: center; padding: var(--space-12) var(--space-6);">
        <div style="width: 80px; height: 80px; border-radius: 50%; background: var(--bg-raised); border: 1px solid var(--border); display: flex; align-items: center; justify-content: center; margin: 0 auto var(--space-6); color: var(--text-dim);">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        </div>
        <h2 style="font-family: var(--font-heading); font-size: 1.5rem; margin-bottom: var(--space-2);">${escapeHtml(title)}</h2>
        <p class="text-muted" style="max-width: 400px; margin: 0 auto var(--space-6);">${escapeHtml(message)}</p>
        ${action ? `<button class="btn btn-primary" onclick="${escapeHtml(action)}">${escapeHtml(action.label || 'Action')}</button>` : ''}
      </div>
    `;
  },

  // Loading skeleton
  skeletonCard() {
    return `
      <div class="card skeleton-card">
        <div class="skeleton skeleton-text long" style="width: 60%;"></div>
        <div class="skeleton skeleton-text medium" style="width: 40%; margin-top: var(--space-2);"></div>
        <div class="skeleton skeleton-text short" style="width: 30%; margin-top: var(--space-4);"></div>
        <div class="skeleton skeleton-text short" style="width: 50%; margin-top: var(--space-2);"></div>
      </div>
    `;
  },

  // Lead card (for drawer/modal)
  leadCard(lead) {
    const badge = this.badgeForStatus(lead.lead_status);
    return `
      <div class="lead-card">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: var(--space-4);">
          <div>
            <h3 style="font-family: var(--font-heading); font-size: 1.25rem; margin-bottom: var(--space-1);">${escapeHtml(lead.customer_name)}</h3>
            <p class="text-muted">${escapeHtml(lead.event_location)}</p>
          </div>
          <span class="badge badge-${badge}">${escapeHtml(lead.lead_status)}</span>
        </div>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: var(--space-3); margin-bottom: var(--space-4);">
          <div><span class="text-dim">Phone</span><br><a href="tel:${escapeHtml(lead.customer_phone)}" style="font-weight: 500;">${escapeHtml(lead.customer_phone)}</a></div>
          <div><span class="text-dim">Email</span><br>${lead.customer_email ? `<a href="mailto:${escapeHtml(lead.customer_email)}">${escapeHtml(lead.customer_email)}</a>` : '<span class="text-dim">—</span>'}</div>
          <div><span class="text-dim">Quotation</span><br>${formatDate(lead.quotation_created || lead.first_seen_at)}</div>
          <div><span class="text-dim">Last Activity</span><br>${formatDate(lead.last_activity_at)}</div>
          <div><span class="text-dim">Quotes</span><br>${lead.quotation_count}</div>
          <div><span class="text-dim">Status</span><br><span class="badge badge-${badge}">${escapeHtml(lead.lead_status)}</span></div>
        </div>
        ${lead.next_follow_up ? `<p><span class="text-dim">Next Follow-up:</span> <strong>${formatDate(lead.next_follow_up)}</strong></p>` : ''}
        ${lead.booking_value ? `<p><span class="text-dim">Booking Value:</span> <strong>₹${formatINR(lead.booking_value)}</strong></p>` : ''}
        ${lead.lost_reason ? `<p><span class="text-dim">Lost Reason:</span> ${escapeHtml(lead.lost_reason)}</p>` : ''}
        ${lead.follow_up_notes ? `<p><span class="text-dim">Notes:</span> ${escapeHtml(lead.follow_up_notes)}</p>` : ''}
      </div>
    `;
  },

  // Quotation row
  quotationRow(q) {
    const badge = this.badgeForStatus(q.status);
    return `
      <tr>
        <td><code style="font-size:0.75rem;">${escapeHtml(q.id?.slice(0,8))}…</code></td>
        <td>${escapeHtml(q.event_date ? formatDate(q.event_date) : '—')}</td>
        <td>${escapeHtml(q.source === 'website' ? 'Website' : 'CRM')}</td>
        <td>${q.version}</td>
        <td>${formatDate(q.created_at)}</td>
        <td>${formatDate(q.event_date)}</td>
        <td>₹${formatINR(q.subtotal)}</td>
        <td>${q.discount_amount ? '-₹' + formatINR(q.discount_amount) : '—'}</td>
        <td><strong>₹${formatINR(q.total)}</strong></td>
        <td><span class="badge badge-${badge}">${escapeHtml(q.status)}</span></td>
        <td>
          <div class="table-actions">
            <button class="table-action" data-action="view-quote" data-id="${escapeHtml(q.id)}" aria-label="View"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
            <button class="table-action" data-action="edit-quote" data-id="${escapeHtml(q.id)}" aria-label="Edit"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
            <button class="table-action" data-action="download-quote" data-id="${escapeHtml(q.id)}" aria-label="Download PDF"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg></button>
            <button class="table-action" data-action="email-quote" data-id="${escapeHtml(q.id)}" aria-label="Email"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg></button>
          </div>
        </td>
      </tr>
    `;
  },

  // Event card (timeline)
  eventCard(event) {
    const statusBadge = {
      'planned': 'badge-pending',
      'done': 'badge-delivered',
      'cancelled': 'badge-cancelled'
    }[event.status] || 'badge-pending';

    return `
      <article class="timeline-event" style="display: flex; gap: var(--space-4); padding: var(--space-4) 0; border-left: 2px solid var(--border); padding-left: var(--space-4); position: relative;">
        <div style="width: 12px; height: 12px; border-radius: 50%; background: var(--accent); border: 3px solid var(--bg); position: absolute; left: -8px; top: var(--space-5); flex-shrink: 0;"></div>
        <div style="flex: 1;">
          <div style="display: flex; align-items: center; gap: var(--space-3); flex-wrap: wrap; margin-bottom: var(--space-2);">
            <strong>${escapeHtml(event.title)}</strong>
            <span class="badge ${statusBadge}">${escapeHtml(event.status)}</span>
          </div>
          <div style="display: flex; gap: var(--space-4); flex-wrap: wrap; font-size: 0.85rem; color: var(--text-muted);">
            ${event.event_date ? `<span>📅 ${formatDate(event.event_date)}</span>` : ''}
            ${event.start_time ? `<span>🕐 ${event.start_time}</span>` : ''}
            ${event.venue ? `<span>📍 ${escapeHtml(event.venue)}</span>` : ''}
            ${event.city ? `<span>🏙 ${escapeHtml(event.city)}</span>` : ''}
          </div>
          ${event.team_notes ? `<p style="margin-top: var(--space-2); font-size: 0.85rem; color: var(--text);">${escapeHtml(event.team_notes)}</p>` : ''}
        </div>
      </article>
    `;
  },

  // Cost component row
  costRow(cost, index) {
    const components = ['albums', 'primary_team', 'secondary_team', 'travelling', 'live', 'led_screens', 'editing', 'other'];
    const labels = {
      albums: 'Albums', primary_team: 'Primary Team', secondary_team: 'Secondary Team',
      travelling: 'Travelling', live: 'Live', led_screens: 'LED Screens', editing: 'Editing', other: 'Other'
    };
    return `
      <tr>
        <td>${index + 1}</td>
        <td><span class="badge badge-pending">${labels[cost.component] || cost.component}</span></td>
        <td>${escapeHtml(cost.label || '')}</td>
        <td>₹${formatINR(cost.planned_amount || 0)}</td>
        <td>₹${formatINR(cost.actual_amount || 0)}</td>
        <td>${escapeHtml(cost.payee || '')}</td>
        <td>${cost.paid_on ? formatDate(cost.paid_on) : '<span class="text-dim">—</span>'}</td>
        <td>${escapeHtml(cost.notes || '')}</td>
      </tr>
    `;
  },

  // Payment milestone row
  milestoneRow(m) {
    return `
      <tr>
        <td>${escapeHtml(m.label)}</td>
        <td>${m.due_date ? formatDate(m.due_date) : '<span class="text-dim">—</span>'}</td>
        <td>₹${formatINR(m.amount)}</td>
        <td><span class="badge badge-${m.status === 'paid' ? 'paid' : m.status === 'partial' ? 'in_progress' : m.status === 'overdue' ? 'lost' : 'pending'}">${escapeHtml(m.status)}</span></td>
        <td>
          <div class="table-actions">
            <button class="table-action" data-action="record-payment" data-milestone="${escapeHtml(m.id)}" aria-label="Record payment"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg></button>
            <button class="table-action" data-action="edit-milestone" data-milestone="${escapeHtml(m.id)}" aria-label="Edit"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
          </div>
        </td>
      </tr>
    `;
  },

  // Invoice row
  invoiceRow(inv) {
    const badge = {
      'draft': 'badge-draft', 'sent': 'badge-sent', 'paid': 'badge-paid', 'void': 'badge-void'
    }[inv.status] || 'badge-draft';
    return `
      <tr>
        <td>${escapeHtml(inv.number)}</td>
        <td>${escapeHtml(inv.client_name)}</td>
        <td>${formatDate(inv.issued_on)}</td>
        <td>${inv.due_date ? formatDate(inv.due_date) : '<span class="text-dim">—</span>'}</td>
        <td>₹${formatINR(inv.total_amount)}</td>
        <td>₹${formatINR(inv.paid_amount)}</td>
        <td><strong>₹${formatINR(inv.amount_due)}</strong></td>
        <td><span class="badge ${badge}">${escapeHtml(inv.status)}</span></td>
        <td>
          <div class="table-actions">
            <button class="table-action" data-action="view-invoice" data-id="${escapeHtml(inv.id)}" aria-label="View"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
            <button class="table-action" data-action="download-invoice" data-id="${escapeHtml(inv.id)}" aria-label="Download PDF"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg></button>
            <button class="table-action" data-action="email-invoice" data-id="${escapeHtml(inv.id)}" aria-label="Email"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg></button>
            <button class="table-action ${inv.status !== 'void' ? '' : 'hidden'}" data-action="void-invoice" data-id="${escapeHtml(inv.id)}" aria-label="Void"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg></button>
          </div>
        </td>
      </tr>
    `;
  },

  // Deliverable card
  deliverableCard(d) {
    const badge = {
      'pending': 'badge-pending', 'in_progress': 'badge-in_progress',
      'ready': 'badge-ready', 'delivered': 'badge-delivered'
    }[d.status] || 'badge-pending';
    return `
      <article class="mobile-card">
        <div class="mobile-card-row"><span class="mobile-card-label">Title</span><span class="mobile-card-value">${escapeHtml(d.title)}</span></div>
        <div class="mobile-card-row"><span class="mobile-card-label">Kind</span><span class="mobile-card-value">${escapeHtml(d.kind || '')}</span></div>
        <div class="mobile-card-row"><span class="mobile-card-label">Due</span><span class="mobile-card-value">${d.due_date ? formatDate(d.due_date) : '<span class="text-dim">—</span>'}</span></div>
        <div class="mobile-card-row"><span class="mobile-card-label">Status</span><span class="mobile-card-value"><span class="badge ${badge}">${escapeHtml(d.status)}</span></span></div>
        ${d.link_url ? `<div class="mobile-card-row"><span class="mobile-card-label">Link</span><span class="mobile-card-value"><a href="${escapeHtml(d.link_url)}" target="_blank" rel="noopener">Open</a></span></div>` : ''}
        ${d.assignee ? `<div class="mobile-card-row"><span class="mobile-card-label">Assignee</span><span class="mobile-card-value">${escapeHtml(d.assignee)}</span></div>` : ''}
        ${d.notes ? `<div class="mobile-card-row"><span class="mobile-card-label">Notes</span><span class="mobile-card-value">${escapeHtml(d.notes)}</span></div>` : ''}
      </article>
    `;
  },

  // Modal helper
  modal(title, body, footer) {
    return `
      <div class="modal-backdrop" data-modal-backdrop></div>
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
        <header class="modal-header">
          <h2 class="modal-title" id="modalTitle">${escapeHtml(title)}</h2>
          <button class="modal-close" data-modal-close aria-label="Close"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
        </header>
        <div class="modal-body">${body}</div>
        ${footer ? `<footer class="modal-footer">${footer}</footer>` : ''}
      </div>
    `;
  },

  // Confirm dialog
  confirmDialog(title, message, confirmLabel, danger = false) {
    return this.modal(title, `<p>${escapeHtml(message)}</p>`, `
      <button class="btn btn-ghost" data-modal-cancel>Cancel</button>
      <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-modal-confirm>${escapeHtml(confirmLabel)}</button>
    `);
  },

  badgeForStatus(status) {
    const map = {
      'New': 'new', 'Contacted': 'contacted', 'Follow-up': 'followup',
      'Negotiation': 'negotiation', 'Booked': 'booked', 'Lost': 'lost',
      'Not Interested': 'notinterested', 'draft': 'draft', 'sent': 'sent',
      'paid': 'paid', 'void': 'void', 'pending': 'pending',
      'in_progress': 'in_progress', 'ready': 'ready', 'delivered': 'delivered',
      'cancelled': 'cancelled', 'superseded': 'superseded', 'rejected': 'rejected',
      'accepted': 'accepted'
    };
    return map[status] || 'new';
  },
};