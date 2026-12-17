/* GET /api/crm/dashboard?from=&to= */
import { json } from "../../_lib/db.js";
import { fresh } from "../../_lib/fresh-db.js";

export const onRequestGet = fresh(async function ({ request, env }) {
  const url = new URL(request.url);
  const from = url.searchParams.get("from") || "";
  const to = url.searchParams.get("to") || "";

  try {
    // Build date filters
    let dateFilter = "";
    const params = [];
    if (from && to) {
      dateFilter = "AND created_at BETWEEN ? AND ?";
      params.push(from + " 00:00:00", to + " 23:59:59");
    } else if (from) {
      dateFilter = "AND created_at >= ?";
      params.push(from + " 00:00:00");
    } else if (to) {
      dateFilter = "AND created_at <= ?";
      params.push(to + " 23:59:59");
    }

    // Run all queries in parallel
    const [
      newLeadsToday,
      quotesCreatedToday,
      quotedValueToday,
      bookedLeadsToday,
      bookingValueToday,
      revenueMonth,
      cashReceivedMonth,
      profitMonth,
      marginMonth,
      pendingPayments,
      overduePayments,
      upcomingEvents,
      followupsDue,
      pipeline,
      conversion,
      revenueChart,
    ] = await Promise.all([
      // New leads today
      env.DB.prepare(`SELECT COUNT(*) as count FROM quote_sessions
        WHERE date(first_seen_at) = date('now')`).first(),
      // Quotes created today
      env.DB.prepare(`SELECT COUNT(*) as count FROM quotes
        WHERE date(created_at) = date('now')`).first(),
      // Quoted value today
      env.DB.prepare(`SELECT SUM(CAST(json_extract(quote_json, '$.total') AS INTEGER)) as total FROM quotes
        WHERE date(created_at) = date('now')`).first(),
      // Booked leads today (from leads with Lead Status = Booked and first_seen_at today)
      env.DB.prepare(`SELECT COUNT(*) as count FROM lead_crm lc
        JOIN quote_sessions qs ON lc.session_id = qs.session_id
        WHERE lc.lead_status = 'Booked' AND date(qs.first_seen_at) = date('now')`).first(),
      // Booking value today
      env.DB.prepare(`SELECT SUM(lc.booking_value) as total FROM lead_crm lc
        JOIN quote_sessions qs ON lc.session_id = qs.session_id
        WHERE lc.lead_status = 'Booked' AND date(qs.first_seen_at) = date('now')`).first(),
      // Revenue this month (invoices paid)
      env.DB.prepare(`SELECT SUM(paid_amount) as total FROM invoices
        WHERE status = 'paid' AND strftime('%Y-%m', issued_on) = strftime('%Y-%m', 'now')`).first(),
      // Cash received this month (payments)
      env.DB.prepare(`SELECT SUM(amount) as total FROM payments
        WHERE strftime('%Y-%m', received_on) = strftime('%Y-%m', 'now')`).first(),
      // Profit this month (revenue - costs)
      env.DB.prepare(`SELECT
        (SELECT SUM(paid_amount) FROM invoices WHERE status = 'paid' AND strftime('%Y-%m', issued_on) = strftime('%Y-%m', 'now')) -
        (SELECT SUM(actual_amount) FROM booking_costs WHERE paid_on IS NOT NULL AND strftime('%Y-%m', paid_on) = strftime('%Y-%m', 'now'))
        as profit`).first(),
      // Margin this month
      env.DB.prepare(`SELECT
        CASE
          WHEN (SELECT SUM(paid_amount) FROM invoices WHERE status = 'paid' AND strftime('%Y-%m', issued_on) = strftime('%Y-%m', 'now')) > 0
          THEN ((SELECT SUM(paid_amount) FROM invoices WHERE status = 'paid' AND strftime('%Y-%m', issued_on) = strftime('%Y-%m', 'now')) -
                (SELECT SUM(actual_amount) FROM booking_costs WHERE paid_on IS NOT NULL AND strftime('%Y-%m', paid_on) = strftime('%Y-%m', 'now'))) * 1.0 /
               (SELECT SUM(paid_amount) FROM invoices WHERE status = 'paid' AND strftime('%Y-%m', issued_on) = strftime('%Y-%m', 'now'))
          ELSE 0
        END as margin`).first(),
      // Pending payments
      env.DB.prepare(`SELECT SUM(pm.amount - COALESCE((SELECT SUM(amount) FROM payments WHERE milestone_id = pm.id), 0)) as total
        FROM payment_milestones pm
        JOIN bookings b ON pm.booking_id = b.id
        WHERE b.status IN ('booked', 'in_progress')
        AND pm.due_date <= date('now')
        AND pm.amount > COALESCE((SELECT SUM(amount) FROM payments WHERE milestone_id = pm.id), 0)`).first(),
      // Overdue payments
      env.DB.prepare(`SELECT SUM(pm.amount - COALESCE((SELECT SUM(amount) FROM payments WHERE milestone_id = pm.id), 0)) as total
        FROM payment_milestones pm
        JOIN bookings b ON pm.booking_id = b.id
        WHERE b.status IN ('booked', 'in_progress')
        AND pm.due_date < date('now')
        AND pm.amount > COALESCE((SELECT SUM(amount) FROM payments WHERE milestone_id = pm.id), 0)`).first(),
      // Upcoming events (30 days)
      env.DB.prepare(`SELECT COUNT(*) as count FROM booking_events
        WHERE event_date BETWEEN date('now') AND date('now', '+30 days')
        AND status = 'planned' AND booking_id IN (SELECT id FROM bookings WHERE status != 'cancelled')`).first(),
      // Follow-ups due
      env.DB.prepare(`SELECT COUNT(*) as count FROM lead_crm
        WHERE next_follow_up IS NOT NULL
        AND next_follow_up <= date('now')
        AND lead_status NOT IN ('Booked', 'Lost', 'Not Interested')`).first(),
      // Pipeline snapshot
      env.DB.prepare(`SELECT lead_status, COUNT(*) as count FROM lead_crm GROUP BY lead_status`).all(),
      // Conversion rate
      env.DB.prepare(`SELECT
        (SELECT COUNT(*) FROM quotes WHERE status = 'submitted') as total_quotes,
        (SELECT COUNT(*) FROM lead_crm WHERE lead_status = 'Booked') as booked_leads`).first(),
      // Revenue chart data (last 12 months)
      env.DB.prepare(`SELECT strftime('%Y-%m', issued_on) as month,
        SUM(total_amount) as revenue,
        SUM(paid_amount) as cash,
        SUM(total_amount) - SUM(COALESCE((SELECT SUM(actual_amount) FROM booking_costs bc JOIN bookings bk ON bc.booking_id = bk.id WHERE bk.id = i.booking_id AND strftime('%Y-%m', bc.paid_on) = strftime('%Y-%m', i.issued_on)), 0)) as profit
        FROM invoices i
        WHERE status IN ('sent', 'paid') AND issued_on >= date('now', '-12 months')
        GROUP BY strftime('%Y-%m', issued_on)
        ORDER BY month`).all(),
    ]);

    return json(200, {
      success: true,
      stats: {
        newLeadsToday: newLeadsToday?.count || 0,
        quotesCreatedToday: quotesCreatedToday?.count || 0,
        quotedValueToday: quotedValueToday?.total || 0,
        bookedLeadsToday: bookedLeadsToday?.count || 0,
        bookingValueToday: bookingValueToday?.total || 0,
        revenueMonth: revenueMonth?.total || 0,
        cashReceivedMonth: cashReceivedMonth?.total || 0,
        profitMonth: profitMonth?.profit || 0,
        marginMonth: marginMonth?.margin || 0,
        pendingPayments: pendingPayments?.total || 0,
        overduePayments: overduePayments?.total || 0,
        upcomingEvents: upcomingEvents?.count || 0,
        followupsDue: followupsDue?.count || 0,
      },
      pipeline: Object.fromEntries((pipeline.results || []).map(r => [r.lead_status, r.count])),
      conversion: {
        totalQuotes: conversion?.total_quotes || 0,
        booked: conversion?.booked_leads || 0,
        rate: conversion?.total_quotes ? conversion.booked_leads / conversion.total_quotes : 0,
      },
      revenueChart: revenueChart.results || [],
    });
  } catch (error) {
    console.error("Dashboard error:", error);
    return json(500, { success: false, code: "dashboard_failed", message: "Failed to load dashboard" });
  }
});