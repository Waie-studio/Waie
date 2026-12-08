import { metric } from '@vercel/functions';
import nodemailer from 'nodemailer';

const TO_INBOX = (process.env.CONTACT_TO_EMAIL || 'info@waie.be').trim();

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isValidEmail(val = '') {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(val).trim());
}

function buildCorsHeaders(origin = '') {
  const allowed =
    !origin ||
    origin.endsWith('waie.be') ||
    origin.endsWith('cloudymoon.be') ||
    origin.endsWith('.vercel.app') ||
    origin.startsWith('http://localhost:');

  return {
    'Access-Control-Allow-Origin': allowed && origin ? origin : 'https://waie.be',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
}

async function sendViaResend({ apiKey, fromCandidates, to, replyTo, subject, html }) {
  let lastError = '';
  for (const fromAddr of fromCandidates) {
    if (!fromAddr) continue;
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddr,
        to: Array.isArray(to) ? to : [to],
        subject,
        html,
        ...(replyTo ? { reply_to: replyTo } : {}),
      }),
    });

    if (res.ok) {
      return { sent: true, usedFrom: fromAddr };
    }

    const bodyText = await res.text().catch(() => '');
    lastError = `Resend ${res.status}: ${bodyText}`;
    // Retry next candidate only when sender domain is not verified (403 / 422)
    if (res.status !== 403 && res.status !== 422) {
      break;
    }
  }
  return { sent: false, error: lastError };
}

async function sendViaSmtp({ to, replyTo, subject, html }) {
  const host = (process.env.SMTP_HOST || 'mail.waie.be').trim();
  const port = Number(process.env.SMTP_PORT || 465);
  const user = (process.env.SMTP_USER || TO_INBOX).trim();
  const pass = (process.env.SMTP_PASS || '').trim();

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  await transporter.sendMail({
    from: `WAIE Platform <${user}>`,
    to,
    ...(replyTo ? { replyTo } : {}),
    subject,
    html,
  });

  return { sent: true, usedFrom: user };
}

export async function OPTIONS(request) {
  const origin = request.headers.get('origin') || '';
  return new Response(null, {
    status: 204,
    headers: buildCorsHeaders(origin),
  });
}

export async function POST(request) {
  const startedAt = performance.now();
  const origin = request.headers.get('origin') || '';
  const corsHeaders = buildCorsHeaders(origin);
  let provider = 'none';

  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      metric('contact.submission', 1, { outcome: 'validation_error', provider });
      return Response.json(
        { ok: false, error: 'Ongeldige aanvraag.' },
        { status: 400, headers: corsHeaders }
      );
    }

    // Honeypot anti-spam trap
    if (body.website_url && String(body.website_url).trim() !== '') {
      metric('contact.submission', 1, { outcome: 'spam_blocked', provider });
      return Response.json({ ok: true }, { status: 200, headers: corsHeaders });
    }

    const name = String(body.name || '').trim().slice(0, 160);
    const contact = String(body.contact || '').trim().slice(0, 180);
    const idea = String(body.idea || '').trim().slice(0, 4000);
    const projectType = String(body.projectType || 'Projectaanvraag').trim().slice(0, 140);
    const audience = String(body.audience || 'Niet opgegeven').trim().slice(0, 140);
    const platforms = String(body.platforms || 'Niet opgegeven').trim().slice(0, 140);
    const sourcePage = String(body.sourcePage || 'waie.be').trim().slice(0, 180);
    const isEN = String(body.lang || 'nl').toLowerCase().startsWith('en');

    if (!name || !contact || !idea) {
      metric('contact.submission', 1, { outcome: 'validation_error', provider });
      return Response.json(
        {
          ok: false,
          error: isEN
            ? 'Please fill in your name, email/phone, and message.'
            : 'Vul je naam, e-mail/telefoon en je bericht in.',
        },
        { status: 400, headers: corsHeaders }
      );
    }

    const replyTo = isValidEmail(contact) ? contact : undefined;
    const subject = `[WAIE] Nieuwe aanvraag (${projectType}) — ${name}`;

    const adminHtml = `
      <div style="font-family:system-ui,-apple-system,'Segoe UI',sans-serif;max-width:620px;margin:0 auto;background:#f8fafc;padding:24px;border-radius:18px;color:#0f172a;">
        <div style="background:linear-gradient(135deg,#0f172a,#312e81);color:#ffffff;padding:22px 24px;border-radius:14px;">
          <div style="font-size:11px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;color:#a5b4fc;">WAIE App- &amp; Game-Platform</div>
          <h1 style="margin:6px 0 0;font-size:20px;font-weight:800;">Nieuwe aanvraag van ${escapeHtml(name)}</h1>
        </div>
        <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;padding:22px 24px;margin-top:16px;font-size:14px;line-height:1.6;">
          <table style="width:100%;border-collapse:collapse;font-size:14px;">
            <tr><td style="padding:7px 0;color:#64748b;font-weight:600;width:36%;">Naam:</td><td style="padding:7px 0;font-weight:800;">${escapeHtml(name)}</td></tr>
            <tr><td style="padding:7px 0;color:#64748b;font-weight:600;">Contact:</td><td style="padding:7px 0;font-weight:800;">${escapeHtml(contact)}</td></tr>
            <tr><td style="padding:7px 0;color:#64748b;font-weight:600;">Type project:</td><td style="padding:7px 0;font-weight:700;">${escapeHtml(projectType)}</td></tr>
            <tr><td style="padding:7px 0;color:#64748b;font-weight:600;">Doelgroep:</td><td style="padding:7px 0;">${escapeHtml(audience)}</td></tr>
            <tr><td style="padding:7px 0;color:#64748b;font-weight:600;">Platformen:</td><td style="padding:7px 0;">${escapeHtml(platforms)}</td></tr>
            <tr><td style="padding:7px 0;color:#64748b;font-weight:600;">Bronpagina:</td><td style="padding:7px 0;">${escapeHtml(sourcePage)}</td></tr>
          </table>
          <hr style="border:none;border-top:1px solid #e2e8f0;margin:16px 0;">
          <div style="font-size:12px;font-weight:800;text-transform:uppercase;color:#4f46e5;margin-bottom:6px;">Omschrijving / Bericht</div>
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px;white-space:pre-wrap;">${escapeHtml(idea)}</div>
        </div>
      </div>
    `;

    const confirmHtml = isEN
      ? `
      <div style="font-family:system-ui,-apple-system,sans-serif;max-width:580px;margin:0 auto;background:#f8fafc;padding:24px;border-radius:18px;color:#0f172a;">
        <div style="background:linear-gradient(135deg,#0f172a,#312e81);color:#ffffff;padding:20px 24px;border-radius:14px;">
          <div style="font-size:11px;font-weight:800;text-transform:uppercase;color:#a5b4fc;">WAIE App &amp; Game Platform</div>
          <h1 style="margin:6px 0 0;font-size:20px;font-weight:800;">We received your project inquiry!</h1>
        </div>
        <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;padding:22px 24px;margin-top:16px;font-size:14px;line-height:1.6;">
          <p style="margin:0 0 12px;">Hi <strong>${escapeHtml(name)}</strong>,</p>
          <p style="margin:0 0 16px;">Thanks for reaching out to <strong>WAIE</strong>. Our Belgian development team will review your message and reply within 24 hours on business days.</p>
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px 14px;font-size:13px;white-space:pre-wrap;">${escapeHtml(idea)}</div>
          <p style="margin:16px 0 0;font-size:12px;color:#64748b;">Questions in the meantime? Simply reply to this email (${escapeHtml(TO_INBOX)}).</p>
        </div>
      </div>`
      : `
      <div style="font-family:system-ui,-apple-system,sans-serif;max-width:580px;margin:0 auto;background:#f8fafc;padding:24px;border-radius:18px;color:#0f172a;">
        <div style="background:linear-gradient(135deg,#0f172a,#312e81);color:#ffffff;padding:20px 24px;border-radius:14px;">
          <div style="font-size:11px;font-weight:800;text-transform:uppercase;color:#a5b4fc;">WAIE App- &amp; Game-Platform</div>
          <h1 style="margin:6px 0 0;font-size:20px;font-weight:800;">We hebben je aanvraag goed ontvangen!</h1>
        </div>
        <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;padding:22px 24px;margin-top:16px;font-size:14px;line-height:1.6;">
          <p style="margin:0 0 12px;">Beste <strong>${escapeHtml(name)}</strong>,</p>
          <p style="margin:0 0 16px;">Bedankt voor je bericht via <strong>waie.be</strong>! Wij bekijken je idee of vraag en nemen gewoonlijk binnen 24 uur op werkdagen persoonlijk contact met je op.</p>
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px 14px;font-size:13px;white-space:pre-wrap;">${escapeHtml(idea)}</div>
          <p style="margin:16px 0 0;font-size:12px;color:#64748b;">Alvast iets toevoegen? Antwoord gerust rechtstreeks op deze e-mail (${escapeHtml(TO_INBOX)}).</p>
        </div>
      </div>`;

    const resendKey = (process.env.RESEND_API_KEY || '').trim();
    const smtpPass = (process.env.SMTP_PASS || '').trim();

    if (resendKey) {
      provider = 'resend';
      const customFrom = (process.env.RESEND_FROM_EMAIL || '').trim();
      const fromCandidates = [
        customFrom,
        'WAIE Platform <info@waie.be>',
        'WAIE Platform <info@veilingvinder.be>',
        'WAIE Platform <onboarding@resend.dev>',
      ];

      const adminRes = await sendViaResend({
        apiKey: resendKey,
        fromCandidates,
        to: TO_INBOX,
        replyTo,
        subject,
        html: adminHtml,
      });

      if (!adminRes.sent) {
        console.error('WAIE contact Resend error:', adminRes.error);
        metric('contact.submission', 1, { outcome: 'error', provider });
        return Response.json(
          {
            ok: false,
            error: isEN
              ? 'Could not send email right now. Please email info@waie.be directly.'
              : 'Verzenden is tijdelijk niet gelukt. Mail gerust rechtstreeks naar info@waie.be.',
          },
          { status: 502, headers: corsHeaders }
        );
      }

      // Send customer confirmation when a verified domain was used
      if (replyTo && adminRes.usedFrom && !adminRes.usedFrom.includes('onboarding@resend.dev')) {
        await sendViaResend({
          apiKey: resendKey,
          fromCandidates: [adminRes.usedFrom],
          to: replyTo,
          replyTo: TO_INBOX,
          subject: isEN
            ? 'Confirmation: we received your message — WAIE'
            : 'Bevestiging: we hebben je aanvraag ontvangen — WAIE',
          html: confirmHtml,
        }).catch(() => {});
      }

      metric('contact.submission', 1, { outcome: 'success', provider });
      return Response.json({ ok: true }, { status: 200, headers: corsHeaders });
    }

    if (smtpPass) {
      provider = 'smtp';
      await sendViaSmtp({
        to: TO_INBOX,
        replyTo,
        subject,
        html: adminHtml,
      });

      if (replyTo) {
        await sendViaSmtp({
          to: replyTo,
          replyTo: TO_INBOX,
          subject: isEN
            ? 'Confirmation: we received your message — WAIE'
            : 'Bevestiging: we hebben je aanvraag ontvangen — WAIE',
          html: confirmHtml,
        }).catch(() => {});
      }

      metric('contact.submission', 1, { outcome: 'success', provider });
      return Response.json({ ok: true }, { status: 200, headers: corsHeaders });
    }

    metric('contact.submission', 1, { outcome: 'unconfigured', provider });
    return Response.json(
      {
        ok: false,
        code: 'EMAIL_NOT_CONFIGURED',
        error: isEN
          ? 'Mail server configuration pending.'
          : 'Mailserver-sleutel (RESEND_API_KEY of SMTP_PASS) moet nog gekoppeld worden.',
      },
      { status: 503, headers: corsHeaders }
    );
  } catch (err) {
    console.error('WAIE contact handler error:', err);
    metric('contact.submission', 1, { outcome: 'error', provider });
    return Response.json(
      { ok: false, error: 'Er ging iets mis bij het versturen.' },
      { status: 500, headers: corsHeaders }
    );
  } finally {
    metric('contact.duration_ms', Math.round(performance.now() - startedAt), { provider });
  }
}
