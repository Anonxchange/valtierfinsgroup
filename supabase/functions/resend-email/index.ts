// =============================================================================
// Supabase Edge Function: resend-email (Unified Outbound + Inbound)
// Required Secrets:
//   supabase secrets set RESEND_API_KEY=re_xxxxxxxxxxxxx
//   supabase secrets set RESEND_FROM_EMAIL="Valtier Financial Group <support@valtierfinsgroup.com>"
// Deploy manually:
//   supabase functions deploy resend-email --no-verify-jwt
// Resend Inbound Webhook URL (Event: email.received):
//   https://<YOUR_PROJECT_REF>.supabase.co/functions/v1/resend-email
// =============================================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

interface SendPayload {
  action?: 'send';
  to?: string;
  toName?: string;
  replyTo?: string;
  subject?: string;
  text?: string;
  inReplyTo?: string;
}

interface ResendWebhookPayload {
  type?: string;
  data?: {
    email_id?: string;
    id?: string;
  };
}

const EMAIL_REGEX = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const EMAIL_ID_REGEX = /^[a-zA-Z0-9_-]{8,128}$/;

function buildCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') ?? '';
  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers':
      'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
  if (
    origin &&
    (origin.startsWith('https://') ||
      origin.startsWith('http://localhost:') ||
      origin.startsWith('http://127.0.0.1:'))
  ) {
    headers['Access-Control-Allow-Origin'] = origin;
  }
  return headers;
}

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  corsHeaders: Record<string, string>
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function parseAddress(raw: string): { email: string; name: string | null } {
  const cleaned = raw.replace(/[\r\n]+/g, ' ').trim();
  const match = cleaned.match(/^(.*?)\s*<([^<>]+)>$/);
  if (match) {
    return {
      name: match[1].replace(/^["']|["']$/g, '').trim().slice(0, 120) || null,
      email: match[2].trim().slice(0, 254),
    };
  }
  return { name: null, email: cleaned.slice(0, 254) };
}

function firstAddress(value: string[] | string | undefined): string {
  if (Array.isArray(value)) return (value[0] ?? '').trim();
  return (value ?? '').trim();
}

function renderValtierEmailHtml(subject: string, textBody: string): string {
  const safeSubject = escapeHtml(subject);
  const paragraphs = textBody
    .split(/\n{2,}/)
    .map(
      (block) =>
        `<p style="margin:0 0 14px;font-size:14px;line-height:1.65;color:#1e293b;">${escapeHtml(
          block
        ).replace(/\n/g, '<br />')}</p>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${safeSubject}</title>
  </head>
  <body style="margin:0;padding:24px 12px;background:#f4f5f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;">
      <tr>
        <td style="background:#0f172a;border-top:4px solid #dc2626;padding:22px 28px;">
          <div style="font-size:18px;font-weight:700;letter-spacing:0.04em;color:#ffffff;">VALTIER FINANCIAL GROUP</div>
          <div style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#cbd5e1;margin-top:4px;">Private Client Support Desk</div>
        </td>
      </tr>
      <tr>
        <td style="padding:28px;">
          <h1 style="margin:0 0 18px;font-size:17px;font-weight:700;color:#0f172a;">${safeSubject}</h1>
          ${paragraphs}
        </td>
      </tr>
      <tr>
        <td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:16px 28px;font-size:11px;line-height:1.6;color:#64748b;">
          Valtier Financial Group · Institutional Private Banking &amp; Client Services.<br />
          This communication may contain confidential client information. Never share your banking PIN or one-time security codes.
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

Deno.serve(async (req: Request) => {
  const corsHeaders = buildCorsHeaders(req);

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405, corsHeaders);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const resendApiKey = Deno.env.get('RESEND_API_KEY');

    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse(
        { error: 'Supabase server environment is not configured.' },
        500,
        corsHeaders
      );
    }

    if (!resendApiKey) {
      return jsonResponse(
        {
          error:
            'RESEND_API_KEY secret is missing. Run: supabase secrets set RESEND_API_KEY=re_xxx',
        },
        500,
        corsHeaders
      );
    }

    const rawBody = (await req.json()) as SendPayload & ResendWebhookPayload;
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // =========================================================================
    // ROUTE A: INBOUND RESEND WEBHOOK (Event: email.received)
    // =========================================================================
    if (typeof rawBody.type === 'string') {
      if (rawBody.type !== 'email.received') {
        return jsonResponse({ ok: true, ignored: rawBody.type }, 200, corsHeaders);
      }

      const emailId = (rawBody.data?.email_id ?? rawBody.data?.id ?? '').trim();
      if (!EMAIL_ID_REGEX.test(emailId)) {
        return jsonResponse({ error: 'Invalid inbound email_id.' }, 400, corsHeaders);
      }

      // Deduplicate Resend webhook retries
      const { data: existing } = await supabaseAdmin
        .from('admin_emails')
        .select('id')
        .eq('resend_id', emailId)
        .eq('direction', 'inbound')
        .maybeSingle();

      if (existing) {
        return jsonResponse({ ok: true, duplicate: true, id: existing.id }, 200, corsHeaders);
      }

      // Verify authenticity by fetching the authoritative email directly from Resend
      // using RESEND_API_KEY (spoofed webhooks with fake IDs are rejected by Resend).
      const detailRes = await fetch(
        `https://api.resend.com/emails/receiving/${encodeURIComponent(emailId)}`,
        {
          method: 'GET',
          headers: { Authorization: `Bearer ${resendApiKey}` },
        }
      );

      if (!detailRes.ok) {
        return jsonResponse(
          { error: 'Could not verify inbound email with Resend.' },
          403,
          corsHeaders
        );
      }

      const detail = (await detailRes.json().catch(() => ({}))) as {
        from?: string;
        to?: string[] | string;
        reply_to?: string[] | string;
        subject?: string;
        text?: string;
        html?: string;
      };

      const fromRaw = (detail.from ?? '').trim();
      if (!fromRaw) {
        return jsonResponse({ error: 'Verified email missing sender address.' }, 400, corsHeaders);
      }

      const parsedFrom = parseAddress(fromRaw);
      const fallbackTo = (Deno.env.get('RESEND_FROM_EMAIL') ?? '').trim();
      const parsedTo = parseAddress(firstAddress(detail.to) || fallbackTo || 'inbox');
      const replyToRaw = firstAddress(detail.reply_to);
      const parsedReplyTo = replyToRaw ? parseAddress(replyToRaw).email : null;
      const subject = (detail.subject ?? '(No Subject)').trim().slice(0, 250) || '(No Subject)';

      const { data: inserted, error: insertError } = await supabaseAdmin
        .from('admin_emails')
        .insert({
          direction: 'inbound',
          from_email: parsedFrom.email,
          from_name: parsedFrom.name,
          to_email: parsedTo.email,
          to_name: parsedTo.name,
          reply_to: parsedReplyTo,
          subject,
          body_text: typeof detail.text === 'string' ? detail.text.slice(0, 50000) : null,
          body_html: typeof detail.html === 'string' ? detail.html.slice(0, 100000) : null,
          status: 'received',
          is_read: false,
          resend_id: emailId,
        })
        .select('id')
        .single();

      if (insertError) {
        return jsonResponse(
          { error: 'Failed to store inbound email in database.' },
          500,
          corsHeaders
        );
      }

      return jsonResponse({ ok: true, id: inserted?.id ?? null }, 200, corsHeaders);
    }

    // =========================================================================
    // ROUTE B: OUTBOUND ADMIN EMAIL (Verified Admin JWT Required)
    // =========================================================================
    const authHeader = req.headers.get('authorization') ?? '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      return jsonResponse(
        { error: 'Missing Authorization bearer token.' },
        401,
        corsHeaders
      );
    }

    const {
      data: { user },
      error: userError,
    } = await supabaseAdmin.auth.getUser(token);

    if (userError || !user) {
      return jsonResponse({ error: 'Invalid or expired session token.' }, 401, corsHeaders);
    }

    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('role, member_status, email')
      .eq('auth_user_id', user.id)
      .maybeSingle();

    if (
      profileError ||
      !profile ||
      profile.role !== 'admin' ||
      profile.member_status !== 'Active'
    ) {
      return jsonResponse(
        { error: 'Administrator privileges are required to send emails.' },
        403,
        corsHeaders
      );
    }

    const rawFrom = (Deno.env.get('RESEND_FROM_EMAIL') ?? '')
      .replace(/[\r\n]+/g, ' ')
      .trim();
    if (!rawFrom) {
      return jsonResponse(
        { error: 'Sender email secret (RESEND_FROM_EMAIL) is not configured.' },
        500,
        corsHeaders
      );
    }
    const parsedFrom = parseAddress(rawFrom);

    const to = (rawBody.to ?? '').trim();
    const toName = (rawBody.toName ?? '').trim().slice(0, 120) || null;
    const replyTo = (rawBody.replyTo ?? '').trim();
    const subject = (rawBody.subject ?? '').replace(/[\r\n]+/g, ' ').trim();
    const text = (rawBody.text ?? '').trim();
    const inReplyTo =
      (rawBody.inReplyTo ?? '').replace(/[\r\n]+/g, '').trim().slice(0, 200) || null;

    if (!EMAIL_REGEX.test(parsedFrom.email)) {
      return jsonResponse({ error: 'Configured RESEND_FROM_EMAIL secret is invalid.' }, 500, corsHeaders);
    }
    if (!EMAIL_REGEX.test(to) || to.length > 254) {
      return jsonResponse({ error: 'Invalid recipient email address.' }, 400, corsHeaders);
    }
    if (replyTo && (!EMAIL_REGEX.test(replyTo) || replyTo.length > 254)) {
      return jsonResponse({ error: 'Invalid Reply-To email address.' }, 400, corsHeaders);
    }
    if (!subject || subject.length > 200) {
      return jsonResponse(
        { error: 'Subject is required and must be 200 characters or fewer.' },
        400,
        corsHeaders
      );
    }
    if (!text || text.length > 20000) {
      return jsonResponse(
        { error: 'Message body is required and must be 20,000 characters or fewer.' },
        400,
        corsHeaders
      );
    }

    const html = renderValtierEmailHtml(subject, text);
    const resendPayload: Record<string, unknown> = {
      from: rawFrom,
      to: [to],
      subject,
      text,
      html,
    };
    if (replyTo) {
      resendPayload.reply_to = replyTo;
    }

    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(resendPayload),
    });

    const resendJson = (await resendRes.json().catch(() => ({}))) as {
      id?: string;
      message?: string;
    };

    if (!resendRes.ok) {
      return jsonResponse(
        {
          error:
            resendJson.message ||
            `Resend API rejected request (HTTP ${resendRes.status}).`,
        },
        502,
        corsHeaders
      );
    }

    const { data: savedRow, error: insertError } = await supabaseAdmin
      .from('admin_emails')
      .insert({
        direction: 'outbound',
        from_email: parsedFrom.email,
        from_name: parsedFrom.name,
        to_email: to,
        to_name: toName,
        reply_to: replyTo || null,
        subject,
        body_text: text,
        body_html: html,
        status: 'sent',
        is_read: true,
        resend_id: resendJson.id ?? null,
        in_reply_to: inReplyTo,
        sent_by_admin_email: profile.email || user.email || null,
      })
      .select('*')
      .single();

    if (insertError) {
      return jsonResponse(
        {
          ok: true,
          id: resendJson.id ?? null,
          warning: 'Email sent via Resend, but logging to admin_emails failed.',
        },
        200,
        corsHeaders
      );
    }

    return jsonResponse(
      { ok: true, id: resendJson.id ?? null, email: savedRow },
      200,
      corsHeaders
    );
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Unexpected server error.' },
      500,
      corsHeaders
    );
  }
});
