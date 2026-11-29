/* =========================================================
   CRM ROUTER - Page definitions
   Each page has: title, render(state), afterRender(state)
   ========================================================= */

import { api } from './api.js';
import { Components } from './components.js';
import { formatINR, formatDate, escapeHtml } from './utils.js';
import { WorkspacePages } from './sheets-crm.js';

const INR = formatINR;

// Dashboard page
const Dashboard = {
  title: 'Dashboard',
  async render() {
    try {
      const data = await api.get('/dashboard');
      return this.renderDashboard(data);
    } catch (err) {
      console.error('Dashboard load failed:', err);
      return Components.emptyState('Dashboard unavailable', 'Could not load dashboard data.');
    }
  },
  renderDashboard(data) {
    const stats = data.stats || {};
    return `
      <div class="page-header">
        <h1 class="page-title-main">Dashboard</h1>
        <p class="page-subtitle">Business overview at a glance</p>
      </div>

      <div class="kpi-grid" role="region" aria-label="Key metrics">
        <article class="kpi-card">
          <div class="kpi-label">New Leads (Today)</div>
          <div class="kpi-value">${stats.newLeadsToday ?? 0}</div>
        </article>
        <article class="kpi-card">
          <div class="kpi-label">Quotations Created (Today)</div>
          <div class="kpi-value">${stats.quotesCreatedToday ?? 0}</div>
        </article>
        <article class="kpi-card">
          <div class="kpi-label">Quoted Value (Today)</div>
          <div class="kpi-value accent">₹${INR(stats.quotedValueToday ?? 0)}</div>
        </article>
        <article class="kpi-card">
          <div class="kpi-label">Booked Leads (Today)</div>
          <div class="kpi-value success">${stats.bookedLeadsToday ?? 0}</div>
        </article>
        <article class="kpi-card">
          <div class="kpi-label">Booking Value (Today)</div>
          <div class="kpi-value success accent">₹${INR(stats.bookingValueToday ?? 0)}</div>
        </article>
        <article class="kpi-card">
          <div class="kpi-label">Revenue (Month)</div>
          <div class="kpi-value accent">₹${INR(stats.revenueMonth ?? 0)}</div>
        </article>
        <article class="kpi-card">
          <div class="kpi-label">Cash Received (Month)</div>
          <div class="kpi-value success">₹${INR(stats.cashReceivedMonth ?? 0)}</div>
        </article>
        <article class="kpi-card">
          <div class="kpi-label">Profit (Month)</div>
          <div class="kpi-value ${(stats.profitMonth ?? 0) >= 0 ? 'success' : 'danger'}">₹${INR(stats.profitMonth ?? 0)}</div>
        </article>
        <article class="kpi-card">
          <div class="kpi-label">Margin (Month)</div>
          <div class="kpi-value">${((stats.marginMonth ?? 0) * 100).toFixed(1)}%</div>
        </article>
        <article class="kpi-card">
          <div class="kpi-label">Pending Payments</div>
          <div class="kpi-value warning">₹${INR(stats.pendingPayments ?? 0)}</div>
        </article>
        <article class="kpi-card">
          <div class="kpi-label">Overdue Payments</div>
          <div class="kpi-value danger">₹${INR(stats.overduePayments ?? 0)}</div>
        </article>
        <article class="kpi-card">
          <div class="kpi-label">Upcoming Events (30 days)</div>
          <div class="kpi-value info">${stats.upcomingEvents ?? 0}</div>
        </article>
        <article class="kpi-card">
          <div class="kpi-label">Follow-ups Due</div>
          <div class="kpi-value warning">${stats.followupsDue ?? 0}</div>
        </article>
      </div>

      <div class="dashboard-grid">
        <section class="card" aria-labelledby="pipelineTitle">
          <header class="card-header">
            <h2 class="card-title" id="pipelineTitle">Pipeline Snapshot</h2>
          </header>
          <div class="card-body">
            ${this.renderPipelineStats(data.pipeline || {})}
          </div>
        </section>

        <section class="card" aria-labelledby="followupsTitle">
          <header class="card-header">
            <h2 class="card-title" id="followupsTitle">Follow-ups Due Today</h2>
            <a href="#leads?filter=followup" class="btn btn-ghost btn-sm">View all</a>
          </header>
          <div class="card-body">
            ${this.renderFollowups(data.followupsDueToday || [])}
          </div>
        </section>

        <section class="card" aria-labelledby="paymentsTitle">
          <header class="card-header">
            <h2 class="card-title" id="paymentsTitle">Pending & Overdue Payments</h2>
            <a href="#payments" class="btn btn-ghost btn-sm">View all</a>
          </header>
          <div class="card-body">
            ${this.renderPayments(data.pendingPayments || [])}
          </div>
        </section>

        <section class="card" aria-labelledby="deliverablesTitle">
          <header class="card-header">
            <h2 class="card-title" id="deliverablesTitle">Deliverables Due Soon</h2>
            <a href="#deliverables" class="btn btn-ghost btn-sm">View all</a>
          </header>
          <div class="card-body">
            ${this.renderDeliverables(data.dueDeliverables || [])}
          </div>
        </section>

        <section class="card" aria-labelledby="eventsTitle">
          <header class="card-header">
            <h2 class="card-title" id="eventsTitle">Upcoming Events (30 days)</h2>
            <a href="#calendar" class="btn btn-ghost btn-sm">Calendar</a>
          </header>
          <div class="card-body">
            ${this.renderUpcomingEvents(data.upcomingEvents || [])}
          </div>
        </section>

        <section class="card" aria-labelledby="conversionTitle">
          <header class="card-header">
            <h2 class="card-title" id="conversionTitle">Quotation → Booking Conversion</h2>
          </header>
          <div class="card-body">
            ${this.renderConversion(data.conversion || {})}
          </div>
        </section>
      </div>

      <section class="card" style="margin-top: var(--space-6);" aria-labelledby="chartsTitle">
        <header class="card-header">
          <h2 class="card-title" id="chartsTitle">Revenue & Profit Trend</h2>
        </header>
        <div class="card-body">
          <div id="revenueChart" style="height: 300px;"></div>
        </div>
      </section>
    `;
  },

  renderPipelineStats(pipeline) {
    const statuses = ['New', 'Contacted', 'Follow-up', 'Negotiation', 'Booked', 'Lost', 'Not Interested'];
    const badges = {
      'New': 'badge-new', 'Contacted': 'badge-contacted', 'Follow-up': 'badge-followup',
      'Negotiation': 'badge-negotiation', 'Booked': 'badge-booked',
      'Lost': 'badge-lost', 'Not Interested': 'badge-notinterested'
    };
    return `
      <div class="pipeline-stats" style="display: flex; flex-wrap: wrap; gap: var(--space-3);">
        ${statuses.map(s => `
          <div class="pipeline-stat" style="flex: 1; min-width: 100px; padding: var(--space-4); background: var(--bg-raised); border-radius: var(--radius-md); text-align: center; border: 1px solid var(--border);">
            <div class="badge ${badges[s]}" style="margin: 0 auto var(--space-2);">${escapeHtml(s)}</div>
            <div style="font-family: var(--font-heading); font-size: 1.5rem; font-weight: 600;">${pipeline[s] ?? 0}</div>
          </div>
        `).join('')}
      </div>
    `;
  },

  renderFollowups(followups) {
    if (!followups.length) return '<p class="text-muted" style="text-align:center;padding:var(--space-6);">No follow-ups due today</p>';
    return `
      <div class="mobile-cards">
        ${followups.slice(0, 5).map(f => `
          <article class="mobile-card">
            <div class="mobile-card-row"><span class="mobile-card-label">Client</span><span class="mobile-card-value">${escapeHtml(f.client_name)}</span></div>
            <div class="mobile-card-row"><span class="mobile-card-label">Phone</span><span class="mobile-card-value"><a href="tel:${escapeHtml(f.phone)}">${escapeHtml(f.phone)}</a></span></div>
            <div class="mobile-card-row"><span class="mobile-card-label">Next Follow-up</span><span class="mobile-card-value">${formatDate(f.next_follow_up)}</span></div>
            <div class="mobile-card-row"><span class="mobile-card-label">Status</span><span class="mobile-card-value"><span class="badge ${this.badgeForStatus(f.lead_status)}">${escapeHtml(f.lead_status)}</span></span></div>
          </article>
        `).join('')}
      </div>
    `;
  },

  renderPayments(payments) {
    if (!payments.length) return '<p class="text-muted" style="text-align:center;padding:var(--space-6);">No pending payments</p>';
    return `
      <div class="table-wrap">
        <table>
          <thead><tr><th>Client</th><th>Event</th><th>Milestone</th><th>Amount</th><th>Due</th><th>Status</th></tr></thead>
          <tbody>
            ${payments.slice(0, 10).map(p => `
              <tr>
                <td>${escapeHtml(p.client_name)}</td>
                <td>${escapeHtml(p.event_label)}</td>
                <td>${escapeHtml(p.milestone_label)}</td>
                <td>₹${INR(p.amount_due)}</td>
                <td>${formatDate(p.due_date)}</td>
                <td><span class="badge ${p.overdue ? 'badge-lost' : 'badge-pending'}">${p.overdue ? 'Overdue' : 'Pending'}</span></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  },

  renderDeliverables(deliverables) {
    if (!deliverables.length) return '<p class="text-muted" style="text-align:center;padding:var(--space-6);">No deliverables due</p>';
    return `
      <div class="mobile-cards">
        ${deliverables.slice(0, 5).map(d => `
          <article class="mobile-card">
            <div class="mobile-card-row"><span class="mobile-card-label">Client</span><span class="mobile-card-value">${escapeHtml(d.client_name)}</span></div>
            <div class="mobile-card-row"><span class="mobile-card-label">Deliverable</span><span class="mobile-card-value">${escapeHtml(d.title)}</span></div>
            <div class="mobile-card-row"><span class="mobile-card-label">Due</span><span class="mobile-card-value">${formatDate(d.due_date)}</span></div>
            <div class="mobile-card-row"><span class="mobile-card-label">Status</span><span class="mobile-card-value"><span class="badge badge-${d.status}">${escapeHtml(d.status)}</span></span></div>
          </article>
        `).join('')}
      </div>
    `;
  },

  renderUpcomingEvents(events) {
    if (!events.length) return '<p class="text-muted" style="text-align:center;padding:var(--space-6);">No upcoming events</p>';
    return `
      <div class="mobile-cards">
        ${events.slice(0, 5).map(e => `
          <article class="mobile-card">
            <div class="mobile-card-row"><span class="mobile-card-label">Client</span><span class="mobile-card-value">${escapeHtml(e.client_name)}</span></div>
            <div class="mobile-card-row"><span class="mobile-card-label">Event</span><span class="mobile-card-value">${escapeHtml(e.title)}</span></div>
            <div class="mobile-card-row"><span class="mobile-card-label">Date</span><span class="mobile-card-value">${formatDate(e.event_date)}</span></div>
            <div class="mobile-card-row"><span class="mobile-card-label">Venue</span><span class="mobile-card-value">${escapeHtml(e.venue || e.city)}</span></div>
          </article>
        `).join('')}
      </div>
    `;
  },

  renderConversion(conversion) {
    return `
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: var(--space-4);">
        <div style="padding: var(--space-4); background: var(--bg-raised); border-radius: var(--radius-md); border: 1px solid var(--border);">
          <div class="text-dim" style="font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em;">Total Quotations</div>
          <div style="font-family: var(--font-heading); font-size: 2rem; font-weight: 600;">${conversion.totalQuotes ?? 0}</div>
        </div>
        <div style="padding: var(--space-4); background: var(--bg-raised); border-radius: var(--radius-md); border: 1px solid var(--border);">
          <div class="text-dim" style="font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em;">Booked</div>
          <div style="font-family: var(--font-heading); font-size: 2rem; font-weight: 600; color: var(--success);">${conversion.booked ?? 0}</div>
        </div>
        <div style="padding: var(--space-4); background: var(--bg-raised); border-radius: var(--radius-md); border: 1px solid var(--border);">
          <div class="text-dim" style="font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em;">Conversion Rate</div>
          <div style="font-family: var(--font-heading); font-size: 2rem; font-weight: 600; color: var(--accent);">${((conversion.rate ?? 0) * 100).toFixed(1)}%</div>
        </div>
      </div>
    `;
  },

  badgeForStatus(status) {
    const map = { 'New': 'new', 'Contacted': 'contacted', 'Follow-up': 'followup', 'Negotiation': 'negotiation', 'Booked': 'booked', 'Lost': 'lost', 'Not Interested': 'notinterested' };
    return map[status] || 'new';
  },

  async afterRender() {
    // Chart.js would go here
  }
};

// Leads page
const Leads = {
  title: 'Leads',
  async render(state) {
    const urlParams = new URLSearchParams(location.hash.split('?')[1] || '');
    const page = parseInt(urlParams.get('page') || '1');
    const size = 25;
    const q = urlParams.get('q') || '';
    const status = urlParams.get('status') || '';
    const from = urlParams.get('from') || '';
    const to = urlParams.get('to') || '';

    try {
      const params = new URLSearchParams({ page, size });
      if (q) params.set('q', q);
      if (status) params.set('status', status);
      if (from) params.set('from', from);
      if (to) params.set('to', to);
      const data = await api.get(`/leads?${params}`);
      return this.renderLeads(data, { q, status, from, to, page });
    } catch (err) {
      console.error('Leads load failed:', err);
      return Components.emptyState('Leads unavailable', 'Could not load leads.');
    }
  },
  renderLeads(data, filters) {
    const leads = data.leads || [];
    const total = data.total || 0;
    const statuses = ['New', 'Contacted', 'Follow-up', 'Negotiation', 'Booked', 'Lost', 'Not Interested'];

    return `
      <div class="page-header">
        <h1 class="page-title-main">Leads</h1>
        <p class="page-subtitle">${total} leads ${total !== 1 ? '' : ''}</p>
      </div>

      <section class="card" style="margin-bottom: var(--space-6);">
        <div class="card-body" style="padding: var(--space-5) var(--space-6);">
          <form class="filters-form" id="leadsFilters" style="display: flex; flex-wrap: wrap; gap: var(--space-4); align-items: flex-end;">
            <div style="flex: 1; min-width: 200px;">
              <label class="form-label">Search</label>
              <input type="search" class="form-input" name="q" placeholder="Name, phone, location, email, session ID" value="${escapeHtml(filters.q)}">
            </div>
            <div style="min-width: 160px;">
              <label class="form-label">Status</label>
              <select class="form-select" name="status">
                <option value="">All statuses</option>
                ${statuses.map(s => `<option value="${s}" ${filters.status === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
            </div>
            <div style="min-width: 160px;">
              <label class="form-label">Quotation From</label>
              <input type="date" class="form-input" name="from" value="${escapeHtml(filters.from)}">
            </div>
            <div style="min-width: 160px;">
              <label class="form-label">To</label>
              <input type="date" class="form-input" name="to" value="${escapeHtml(filters.to)}">
            </div>
            <div style="display: flex; gap: var(--space-2);">
              <button type="submit" class="btn btn-primary">Filter</button>
              <button type="button" class="btn btn-ghost" id="clearFilters">Clear</button>
            </div>
          </form>
        </div>
      </section>

      <div class="tabs" role="tablist" style="margin-bottom: var(--space-4);">
        <button role="tab" class="tab-btn active" data-view="table" aria-selected="true">Table</button>
        <button role="tab" class="tab-btn" data-view="kanban" aria-selected="false">Kanban</button>
      </div>

      <div class="tab-panels">
        <div role="tabpanel" class="tab-panel active" id="tableView">
          ${this.renderTable(leads)}
        </div>
        <div role="tabpanel" class="tab-panel" id="kanbanView" hidden>
          ${this.renderKanban(leads)}
        </div>
      </div>

      ${this.renderPagination(filters.page, Math.ceil(total / 25), filters)}
    `;
  },
  renderTable(leads) {
    if (!leads.length) {
      return '<p class="text-muted" style="text-align:center;padding:var(--space-10);">No leads found</p>';
    }
    return `
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Session ID</th><th>Customer</th><th>Phone</th><th>Email</th><th>Location</th>
              <th>Quotation Created</th><th>Last Activity</th><th>Quotes</th><th>Builds</th>
              <th>Downloads</th><th>Inactivity</th><th>Status</th><th>Next Follow-up</th>
              <th>Booking Value</th><th>Lost Reason</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${leads.map(l => `
              <tr>
                <td><code style="font-size:0.75rem;">${escapeHtml(l.session_id.slice(0,12))}…</code></td>
                <td>${escapeHtml(l.customer_name)}</td>
                <td><a href="tel:${escapeHtml(l.customer_phone)}">${escapeHtml(l.customer_phone)}</a></td>
                <td>${l.customer_email ? `<a href="mailto:${escapeHtml(l.customer_email)}">${escapeHtml(l.customer_email)}</a>` : '<span class="text-dim">—</span>'}</td>
                <td>${escapeHtml(l.event_location)}</td>
                <td>${formatDate(l.quotation_created || l.first_seen_at)}</td>
                <td>${formatDate(l.last_activity_at)}</td>
                <td>${l.quotation_count}</td>
                <td>${l.build_count}</td>
                <td>${l.download_count}</td>
                <td>${l.inactivity_count}</td>
                <td><span class="badge badge-${this.badgeForStatus(l.lead_status)}">${escapeHtml(l.lead_status)}</span></td>
                <td>${l.next_follow_up ? formatDate(l.next_follow_up) : '<span class="text-dim">—</span>'}</td>
                <td>${l.booking_value ? '₹' + INR(l.booking_value) : '<span class="text-dim">—</span>'}</td>
                <td>${escapeHtml(l.lost_reason || '')}</td>
                <td>
                  <div class="table-actions">
                    <button class="table-action" data-action="view" data-session="${escapeHtml(l.session_id)}" aria-label="View lead"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
                    <button class="table-action" data-action="edit" data-session="${escapeHtml(l.session_id)}" aria-label="Edit lead"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
                    <button class="table-action" data-action="convert" data-session="${escapeHtml(l.session_id)}" aria-label="Convert to booking"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg></button>
                    <button class="table-action danger" data-action="delete" data-session="${escapeHtml(l.session_id)}" aria-label="Delete lead"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <div class="mobile-cards" style="display: none;">
        ${leads.map(l => `
          <article class="mobile-card">
            <div class="mobile-card-row"><span class="mobile-card-label">Name</span><span class="mobile-card-value">${escapeHtml(l.customer_name)}</span></div>
            <div class="mobile-card-row"><span class="mobile-card-label">Phone</span><span class="mobile-card-value"><a href="tel:${escapeHtml(l.customer_phone)}">${escapeHtml(l.customer_phone)}</a></span></div>
            <div class="mobile-card-row"><span class="mobile-card-label">Email</span><span class="mobile-card-value">${l.customer_email ? `<a href="mailto:${escapeHtml(l.customer_email)}">${escapeHtml(l.customer_email)}</a>` : '<span class="text-dim">—</span>'}</span></div>
            <div class="mobile-card-row"><span class="mobile-card-label">Location</span><span class="mobile-card-value">${escapeHtml(l.event_location)}</span></div>
            <div class="mobile-card-row"><span class="mobile-card-label">Quotation Created</span><span class="mobile-card-value">${formatDate(l.quotation_created || l.first_seen_at)}</span></div>
            <div class="mobile-card-row"><span class="mobile-card-label">Last Activity</span><span class="mobile-card-value">${formatDate(l.last_activity_at)}</span></div>
            <div class="mobile-card-row"><span class="mobile-card-label">Status</span><span class="mobile-card-value"><span class="badge badge-${this.badgeForStatus(l.lead_status)}">${escapeHtml(l.lead_status)}</span></span></div>
            <div class="mobile-card-row"><span class="mobile-card-label">Next Follow-up</span><span class="mobile-card-value">${l.next_follow_up ? formatDate(l.next_follow_up) : '<span class="text-dim">—</span>'}</span></div>
            <div class="mobile-card-row"><span class="mobile-card-label">Booking Value</span><span class="mobile-card-value">${l.booking_value ? '₹' + INR(l.booking_value) : '<span class="text-dim">—</span>'}</span></div>
            <div class="mobile-card-row"><span class="mobile-card-label">Actions</span><span class="mobile-card-value">
              <div class="table-actions">
                <button class="table-action" data-action="view" data-session="${escapeHtml(l.session_id)}" aria-label="View lead"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
                <button class="table-action" data-action="edit" data-session="${escapeHtml(l.session_id)}" aria-label="Edit lead"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
                <button class="table-action" data-action="convert" data-session="${escapeHtml(l.session_id)}" aria-label="Convert to booking"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg></button>
                <button class="table-action danger" data-action="delete" data-session="${escapeHtml(l.session_id)}" aria-label="Delete lead"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
              </div>
            </span></div>
          </article>
        `).join('')}
      </div>
    `;
  },
  renderKanban(leads) {
    const statuses = ['New', 'Contacted', 'Follow-up', 'Negotiation', 'Booked', 'Lost', 'Not Interested'];
    const grouped = {};
    statuses.forEach(s => grouped[s] = []);
    leads.forEach(l => { if (grouped[l.lead_status]) grouped[l.lead_status].push(l); });

    return `
      <div class="kanban-board" style="display: flex; gap: var(--space-4); overflow-x: auto; padding-bottom: var(--space-4); min-height: 500px;">
        ${statuses.map(status => `
          <section class="kanban-column" data-status="${status}" style="flex: 0 0 280px; background: var(--bg-raised); border-radius: var(--radius-lg); border: 1px solid var(--border); display: flex; flex-direction: column; min-height: 400px;">
            <header style="padding: var(--space-4); border-bottom: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between;">
              <span class="badge badge-${this.badgeForStatus(status)}">${escapeHtml(status)}</span>
              <span style="font-family: var(--font-heading); font-size: 1.25rem; font-weight: 600;">${grouped[status].length}</span>
            </header>
            <div class="kanban-cards" style="flex: 1; overflow-y: auto; padding: var(--space-3);">
              ${grouped[status].map(l => `
                <article class="kanban-card" draggable="true" data-session="${escapeHtml(l.session_id)}" style="background: var(--bg-surface); border: 1px solid var(--border); border-radius: var(--radius-md); padding: var(--space-3); margin-bottom: var(--space-3); cursor: grab; transition: box-shadow var(--transition-fast), transform var(--transition-fast);">
                  <div style="font-weight: 600; margin-bottom: var(--space-2);">${escapeHtml(l.customer_name)}</div>
                  <div style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: var(--space-1);">${escapeHtml(l.event_location)}</div>
                  <div style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: var(--space-1);">${l.event_date ? formatDate(l.event_date) : ''}</div>
                  <div style="font-size: 0.8rem; color: var(--accent); font-weight: 500; margin-bottom: var(--space-2);">₹${INR(l.latest_quotation_value || 0)}</div>
                  ${l.next_follow_up ? `<div style="font-size: 0.7rem; color: var(--warning);">Follow-up: ${formatDate(l.next_follow_up)}</div>` : ''}
                </article>
              `).join('')}
            </div>
          </section>
        `).join('')}
      </div>
    `;
  },
  renderPagination(currentPage, totalPages, filters) {
    if (totalPages <= 1) return '';
    const params = new URLSearchParams();
    if (filters.q) params.set('q', filters.q);
    if (filters.status) params.set('status', filters.status);
    if (filters.from) params.set('from', filters.from);
    if (filters.to) params.set('to', filters.to);

    let html = '<nav class="pagination" style="display: flex; justify-content: center; gap: var(--space-2); margin-top: var(--space-6);">';
    if (currentPage > 1) {
      params.set('page', currentPage - 1);
      html += `<a href="#leads?${params}" class="btn btn-ghost btn-sm">← Previous</a>`;
    }
    for (let i = Math.max(1, currentPage - 2); i <= Math.min(totalPages, currentPage + 2); i++) {
      params.set('page', i);
      html += `<a href="#leads?${params}" class="btn ${i === currentPage ? 'btn-primary' : 'btn-ghost'} btn-sm" style="min-width: 40px;">${i}</a>`;
    }
    if (currentPage < totalPages) {
      params.set('page', currentPage + 1);
      html += `<a href="#leads?${params}" class="btn btn-ghost btn-sm">Next →</a>`;
    }
    html += '</nav>';
    return html;
  },
  badgeForStatus(status) {
    const map = { 'New': 'new', 'Contacted': 'contacted', 'Follow-up': 'followup', 'Negotiation': 'negotiation', 'Booked': 'booked', 'Lost': 'lost', 'Not Interested': 'notinterested' };
    return map[status] || 'new';
  },
  afterRender(state) {
    // Tab switching
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => { b.classList.remove('active'); b.setAttribute('aria-selected', 'false'); });
        document.querySelectorAll('.tab-panel').forEach(p => p.hidden = true);
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        document.getElementById(`${btn.dataset.view}View`).hidden = false;
      });
    });

    // Filter form
    const form = document.getElementById('leadsFilters');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        const params = new URLSearchParams();
        for (const [k, v] of fd) if (v) params.set(k, v);
        location.hash = `#leads?${params}`;
      });
    }
    document.getElementById('clearFilters')?.addEventListener('click', () => {
      location.hash = '#leads';
    });

    // Lead actions (delegated)
    document.querySelectorAll('[data-action="view"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const sessionId = btn.dataset.session;
        navigate(`clients/${sessionId}`);
      });
    });
  }
};

// Placeholder pages
const placeholderPages = ['clients', 'quotations', 'invoices', 'payments', 'deliverables', 'calendar', 'emails', 'settings'].reduce((acc, name) => {
  acc[name] = {
    title: name.charAt(0).toUpperCase() + name.slice(1),
    render() {
      return Components.emptyState(`${name.charAt(0).toUpperCase() + name.slice(1)}`, `This page is under construction.`);
    }
  };
  return acc;
}, {});

// Client detail page (dynamic route)
const ClientDetail = {
  title: 'Client',
  async render(state) {
    const sessionId = state.currentRoute.split('/')[1];
    if (!sessionId) return Components.emptyState('Client not found', 'Invalid client reference.');

    try {
      const client = await api.get(`/clients/${sessionId}`);
      return this.renderClient(client);
    } catch (err) {
      console.error('Client load failed:', err);
      return Components.emptyState('Client not found', 'Could not load client details.');
    }
  },
  renderClient(client) {
    return `
      <div class="page-header">
        <h1 class="page-title-main">${escapeHtml(client.name)}</h1>
        <p class="page-subtitle">${escapeHtml(client.phone)} • ${escapeHtml(client.email || 'No email')} • ${escapeHtml(client.city)}</p>
      </div>

      <div class="tabs" role="tablist" style="margin-bottom: var(--space-4);">
        ${['Overview', 'Quotations', 'Timeline', 'Costs & Profit', 'Payments', 'Invoices', 'Deliverables', 'Emails', 'Notes'].map((t, i) => `
          <button role="tab" class="tab-btn ${i === 0 ? 'active' : ''}" data-tab="${t.toLowerCase().replace(/\s+/g, '-')}" aria-selected="${i === 0}">${t}</button>
        `).join('')}
      </div>

      <div class="tab-panels">
        ${['Overview', 'Quotations', 'Timeline', 'Costs & Profit', 'Payments', 'Invoices', 'Deliverables', 'Emails', 'Notes'].map((t, i) => `
          <div role="tabpanel" class="tab-panel ${i === 0 ? 'active' : ''}" id="tab-${t.toLowerCase().replace(/\s+/g, '-')}" ${i !== 0 ? 'hidden' : ''}>
            ${this.renderTab(t, client)}
          </div>
        `).join('')}
      </div>
    `;
  },
  renderTab(tab, client) {
    return `<p class="text-muted" style="padding: var(--space-10); text-align: center;">${tab} tab - coming soon</p>`;
  },
  afterRender(state) {
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => { b.classList.remove('active'); b.setAttribute('aria-selected', 'false'); });
        document.querySelectorAll('.tab-panel').forEach(p => p.hidden = true);
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        document.getElementById(`tab-${btn.dataset.tab}`).hidden = false;
      });
    });
  }
};

// Router object
export const Router = {
  ...placeholderPages,
  ...WorkspacePages,
  // Retain legacy deep links without exposing unfinished modules in the main navigation.
  leads: WorkspacePages.customers,
  clients: WorkspacePages.customers,
};

// Handle dynamic routes
export function resolveRoute(route) {
  if (route.startsWith('clients/')) return ClientDetail;
  return Router[route] || { render: () => Components.emptyState('Not found', 'Page not found') };
}