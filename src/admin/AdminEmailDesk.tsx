import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Inbox,
  Loader2,
  Mail,
  MailOpen,
  PenSquare,
  RefreshCw,
  Reply,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import { MemberRecord } from '../types/banking';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export interface AdminEmailRecord {
  id: string;
  direction: 'inbound' | 'outbound';
  from_email: string;
  from_name: string | null;
  to_email: string;
  to_name: string | null;
  reply_to: string | null;
  subject: string;
  body_text: string | null;
  body_html: string | null;
  status: string;
  is_read: boolean;
  resend_id: string | null;
  in_reply_to: string | null;
  sent_by_admin_email: string | null;
  created_at: string;
}

export interface ComposePrefill {
  to: string;
  toName?: string;
  subject?: string;
  body?: string;
  inReplyTo?: string;
  nonce: number;
}

interface AdminEmailDeskProps {
  members: MemberRecord[];
  adminEmail?: string;
  onToast?: (message: string) => void;
  onLogAdminAction?: (
    action: string,
    targetMemberId: string | null,
    details?: Record<string, unknown>
  ) => void;
  initialCompose?: ComposePrefill | null;
}

type DeskSubTab = 'inbox' | 'sent' | 'compose' | 'setup';

const INPUT_CLS =
  'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';

const TEXTAREA_CLS =
  'flex w-full rounded-md border border-input bg-background px-3 py-2.5 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';

const EMAIL_TEMPLATES: {
  id: string;
  label: string;
  subject: string;
  body: string;
}[] = [
  {
    id: 'blank',
    label: 'Blank Message',
    subject: '',
    body: '',
  },
  {
    id: 'support_followup',
    label: 'Support Follow-Up',
    subject: 'Update on Your Valtier Support Inquiry',
    body:
      'Dear Client,\n\nThank you for contacting Valtier Financial Group Private Client Support. Our specialist desk has reviewed your inquiry and updated your account file accordingly.\n\nIf you require any further assistance, simply reply directly to this email.\n\nWarm regards,\nValtier Private Client Support',
  },
  {
    id: 'kyc_notice',
    label: 'KYC Verification Notice',
    subject: 'Action Required: Identity Verification Update',
    body:
      'Dear Client,\n\nWe are writing regarding your identity verification (KYC) review with Valtier Financial Group. Please sign in to your Member Dashboard to review your current verification status or submit any remaining documentation.\n\nWarm regards,\nValtier Compliance & Onboarding Desk',
  },
  {
    id: 'transfer_notice',
    label: 'Transfer & Wire Confirmation',
    subject: 'Valtier Private Banking — Transfer Status Notice',
    body:
      'Dear Client,\n\nThis is a formal notification regarding your recent transfer activity with Valtier Financial Group. Full transaction details and official account statements are available inside your Member Portal.\n\nWarm regards,\nValtier Treasury & Settlements Desk',
  },
  {
    id: 'security_alert',
    label: 'Account Security Advisory',
    subject: 'Important Security Notice — Valtier Financial Group',
    body:
      'Dear Client,\n\nAs part of our ongoing account protection procedures, we recommend reviewing your recent login activity and verifying your transaction PIN settings inside Profile & Security.\n\nIf you did not authorize a recent change, reply to this email immediately.\n\nWarm regards,\nValtier Security Operations',
  },
];

function stripHtmlToPlainText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function getReadableBody(email: AdminEmailRecord): string {
  if (email.body_text && email.body_text.trim().length > 0) {
    return email.body_text;
  }
  if (email.body_html && email.body_html.trim().length > 0) {
    return stripHtmlToPlainText(email.body_html);
  }
  return '(No message body)';
}

function formatEmailTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function isMissingTableError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  const code = (err.code ?? '').toUpperCase();
  const msg = (err.message ?? '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('could not find the table') ||
    msg.includes('relation "public.admin_emails" does not exist') ||
    msg.includes('admin_emails')
  );
}

const FROM_STORAGE_KEY = 'valtier_admin_resend_from';

const SETUP_CLI_SNIPPET = `# 1. Link your Supabase project (if not already linked)
supabase link --project-ref <YOUR_PROJECT_REF>

# 2. Set ONLY ONE secret on Supabase (never put this in frontend .env)
supabase secrets set RESEND_API_KEY=re_xxxxxxxxxxxxx

# 3. Deploy the single unified Edge Function (handles BOTH send + receive)
supabase functions deploy resend-email --no-verify-jwt`;

export function AdminEmailDesk({
  members,
  adminEmail,
  onToast,
  onLogAdminAction,
  initialCompose,
}: AdminEmailDeskProps) {
  const [subTab, setSubTab] = useState<DeskSubTab>('inbox');
  const [emails, setEmails] = useState<AdminEmailRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [tableMissing, setTableMissing] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Compose state
  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  const [fromAddress, setFromAddress] = useState<string>(() => {
    try {
      return (
        window.localStorage.getItem(FROM_STORAGE_KEY) ||
        'Valtier Support <onboarding@resend.dev>'
      );
    } catch {
      return 'Valtier Support <onboarding@resend.dev>';
    }
  });
  const [toEmail, setToEmail] = useState<string>('');
  const [toName, setToName] = useState<string>('');
  const [replyTo, setReplyTo] = useState<string>('');
  const [subject, setSubject] = useState<string>('');
  const [bodyText, setBodyText] = useState<string>('');
  const [inReplyToId, setInReplyToId] = useState<string | null>(null);
  const [sending, setSending] = useState<boolean>(false);
  const [sendFeedback, setSendFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? '';
  const projectBaseUrl = supabaseUrl
    ? supabaseUrl.replace(/\/+$/, '')
    : 'https://<YOUR_PROJECT_REF>.supabase.co';
  const inboundWebhookUrl = `${projectBaseUrl}/functions/v1/resend-email`;

  const notify = useCallback(
    (msg: string) => {
      if (onToast) onToast(msg);
    },
    [onToast]
  );

  const fetchEmails = useCallback(async () => {
    if (!supabase || !isSupabaseConfigured) {
      setLoadError('Supabase is not configured in this environment.');
      return;
    }
    setLoading(true);
    setLoadError('');
    try {
      const { data, error } = await supabase
        .from('admin_emails')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);

      if (error) {
        if (isMissingTableError(error)) {
          setTableMissing(true);
        } else {
          setLoadError(error.message || 'Unable to load emails.');
        }
        setEmails([]);
        return;
      }
      setTableMissing(false);
      setEmails((data ?? []) as AdminEmailRecord[]);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load emails.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchEmails();
  }, [fetchEmails]);

  // Live Realtime updates for incoming & outgoing emails
  useEffect(() => {
    const client = supabase;
    if (!client || !isSupabaseConfigured || tableMissing) return;
    const channel = client
      .channel('admin-emails-desk-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'admin_emails' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const next = payload.new as AdminEmailRecord;
            setEmails((prev) =>
              prev.some((e) => e.id === next.id) ? prev : [next, ...prev]
            );
            if (next.direction === 'inbound') {
              notify(`New inbound email from ${next.from_email}`);
            }
          } else if (payload.eventType === 'UPDATE') {
            const updated = payload.new as AdminEmailRecord;
            setEmails((prev) =>
              prev.map((e) => (e.id === updated.id ? updated : e))
            );
          } else if (payload.eventType === 'DELETE') {
            const removedId = (payload.old as { id?: string })?.id;
            if (removedId) {
              setEmails((prev) => prev.filter((e) => e.id !== removedId));
            }
          }
        }
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [tableMissing, notify]);

  // Pre-fill Compose when invoked from a Support Ticket
  useEffect(() => {
    if (!initialCompose) return;
    setToEmail(initialCompose.to);
    setToName(initialCompose.toName ?? '');
    setSubject(initialCompose.subject ?? '');
    if (initialCompose.body) setBodyText(initialCompose.body);
    setInReplyToId(initialCompose.inReplyTo ?? null);
    setSelectedMemberId('');
    setSendFeedback(null);
    setSubTab('compose');
  }, [initialCompose]);

  const inboxEmails = useMemo(
    () => emails.filter((e) => e.direction === 'inbound'),
    [emails]
  );
  const sentEmails = useMemo(
    () => emails.filter((e) => e.direction === 'outbound'),
    [emails]
  );
  const unreadCount = useMemo(
    () => inboxEmails.filter((e) => !e.is_read).length,
    [inboxEmails]
  );

  const visibleList = useMemo(() => {
    const base = subTab === 'sent' ? sentEmails : inboxEmails;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (e) =>
        e.subject.toLowerCase().includes(q) ||
        e.from_email.toLowerCase().includes(q) ||
        (e.from_name ?? '').toLowerCase().includes(q) ||
        e.to_email.toLowerCase().includes(q) ||
        (e.to_name ?? '').toLowerCase().includes(q) ||
        getReadableBody(e).toLowerCase().includes(q)
    );
  }, [subTab, inboxEmails, sentEmails, searchQuery]);

  const selectedEmail = useMemo(
    () => visibleList.find((e) => e.id === selectedId) ?? visibleList[0] ?? null,
    [visibleList, selectedId]
  );

  const handleMarkRead = async (email: AdminEmailRecord, nextRead: boolean) => {
    if (!supabase) return;
    setEmails((prev) =>
      prev.map((row) => (row.id === email.id ? { ...row, is_read: nextRead } : row))
    );
    const { error } = await supabase
      .from('admin_emails')
      .update({ is_read: nextRead })
      .eq('id', email.id);
    if (error) {
      notify('Could not update email read state.');
      void fetchEmails();
    }
  };

  const handleSelectEmail = (email: AdminEmailRecord) => {
    setSelectedId(email.id);
    if (email.direction === 'inbound' && !email.is_read) {
      void handleMarkRead(email, true);
    }
  };

  const handleDeleteEmail = async (email: AdminEmailRecord) => {
    if (!supabase) return;
    const { error } = await supabase
      .from('admin_emails')
      .delete()
      .eq('id', email.id);
    if (error) {
      notify(error.message || 'Failed to delete email.');
      return;
    }
    setEmails((prev) => prev.filter((row) => row.id !== email.id));
    if (selectedId === email.id) setSelectedId(null);
    notify('Email deleted from Support Desk.');
  };

  const handleReply = (email: AdminEmailRecord) => {
    const replyTarget =
      email.direction === 'inbound'
        ? email.reply_to || email.from_email
        : email.to_email;
    const replyTargetName =
      email.direction === 'inbound' ? email.from_name ?? '' : email.to_name ?? '';
    const cleanSubject = /^re:/i.test(email.subject)
      ? email.subject
      : `Re: ${email.subject}`;
    const excerpt = getReadableBody(email)
      .split('\n')
      .slice(0, 8)
      .map((line) => `> ${line}`)
      .join('\n');

    setToEmail(replyTarget);
    setToName(replyTargetName);
    setSubject(cleanSubject);
    setBodyText(
      `\n\n---\nOn ${formatEmailTimestamp(email.created_at)}, ${email.from_email} wrote:\n${excerpt}`
    );
    setInReplyToId(email.resend_id || email.id);
    setSelectedMemberId('');
    setSendFeedback(null);
    setSubTab('compose');
  };

  const handlePickMember = (memberId: string) => {
    setSelectedMemberId(memberId);
    const m = members.find((item) => item.id === memberId);
    if (m) {
      setToEmail(m.profile.email);
      setToName(m.profile.fullName);
    }
  };

  const handleApplyTemplate = (templateId: string) => {
    const tpl = EMAIL_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    if (tpl.subject) setSubject(tpl.subject);
    if (tpl.body) {
      const greeting = toName ? `Dear ${toName},` : 'Dear Client,';
      setBodyText(tpl.body.replace(/^Dear Client,/i, greeting));
    } else {
      setBodyText('');
    }
  };

  const handleSendEmail = async (e: FormEvent) => {
    e.preventDefault();
    setSendFeedback(null);

    if (!supabase || !isSupabaseConfigured) {
      setSendFeedback({
        type: 'error',
        message: 'Supabase client is not configured.',
      });
      return;
    }

    const trimmedTo = toEmail.trim();
    const trimmedSubject = subject.trim();
    const trimmedBody = bodyText.trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedTo)) {
      setSendFeedback({
        type: 'error',
        message: 'Please enter a valid recipient email address.',
      });
      return;
    }
    if (!trimmedSubject || !trimmedBody) {
      setSendFeedback({
        type: 'error',
        message: 'Subject and message body are required.',
      });
      return;
    }

    setSending(true);
    try {
      const trimmedFrom = fromAddress.trim();
      if (trimmedFrom) {
        try {
          window.localStorage.setItem(FROM_STORAGE_KEY, trimmedFrom);
        } catch {
          // ignore storage quota errors
        }
      }

      const { data, error } = await supabase.functions.invoke('resend-email', {
        body: {
          action: 'send',
          from: trimmedFrom || undefined,
          to: trimmedTo,
          toName: toName.trim() || undefined,
          replyTo: replyTo.trim() || undefined,
          subject: trimmedSubject,
          text: trimmedBody,
          inReplyTo: inReplyToId || undefined,
        },
      });

      if (error) {
        let detail = error.message || 'Edge Function request failed.';
        if (detail.toLowerCase().includes('failed to send a request')) {
          detail =
            'The "resend-email" Edge Function is not deployed on Supabase yet. Open the "Edge Function Setup" tab for manual deployment commands.';
        }
        setSendFeedback({ type: 'error', message: detail });
        return;
      }

      const payload = data as { ok?: boolean; error?: string; email?: AdminEmailRecord } | null;
      if (payload?.error) {
        setSendFeedback({ type: 'error', message: payload.error });
        return;
      }

      if (payload?.email) {
        setEmails((prev) =>
          prev.some((row) => row.id === payload.email!.id)
            ? prev
            : [payload.email!, ...prev]
        );
      } else {
        void fetchEmails();
      }

      const matchedMember = members.find(
        (m) => m.profile.email.toLowerCase() === trimmedTo.toLowerCase()
      );
      if (onLogAdminAction) {
        onLogAdminAction('send_support_email', matchedMember?.id ?? null, {
          to: trimmedTo,
          subject: trimmedSubject,
          sentBy: adminEmail ?? 'admin',
        });
      }

      notify(`Email sent to ${trimmedTo} via Resend.`);
      setSendFeedback({
        type: 'success',
        message: `Email delivered to ${trimmedTo} via Resend and archived in Sent.`,
      });
      setSubject('');
      setBodyText('');
      setInReplyToId(null);
    } catch (err) {
      setSendFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to send email.',
      });
    } finally {
      setSending(false);
    }
  };

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      notify('Copied to clipboard.');
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      notify('Copy failed — please highlight and copy manually.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Sub-Navigation Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-lg border bg-card p-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSubTab('inbox')}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
              subTab === 'inbox'
                ? 'bg-red-600 text-white shadow-sm'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            }`}
          >
            <Inbox className="h-3.5 w-3.5" />
            Inbox
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                subTab === 'inbox'
                  ? 'bg-white/20 text-white'
                  : unreadCount > 0
                    ? 'bg-red-600 text-white'
                    : 'bg-muted text-muted-foreground'
              }`}
            >
              {unreadCount > 0 ? `${unreadCount} new` : inboxEmails.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('sent')}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
              subTab === 'sent'
                ? 'bg-red-600 text-white shadow-sm'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            }`}
          >
            <Send className="h-3.5 w-3.5" />
            Sent
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                subTab === 'sent'
                  ? 'bg-white/20 text-white'
                  : 'bg-muted text-muted-foreground'
              }`}
            >
              {sentEmails.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSendFeedback(null);
              setSubTab('compose');
            }}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
              subTab === 'compose'
                ? 'bg-red-600 text-white shadow-sm'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            }`}
          >
            <PenSquare className="h-3.5 w-3.5" />
            Compose Email
          </button>

          <button
            type="button"
            onClick={() => setSubTab('setup')}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
              subTab === 'setup'
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 shadow-sm'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" />
            Edge Function Setup
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-medium text-muted-foreground">
            Powered by Resend · Supabase Edge Functions
          </span>
          <button
            type="button"
            onClick={() => void fetchEmails()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-md border border-input bg-background hover:bg-accent text-xs font-medium h-8 px-3"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Sync
          </button>
        </div>
      </div>

      {/* Missing Table Setup Notice */}
      {tableMissing && subTab !== 'setup' && (
        <div className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold text-amber-900 dark:text-amber-200">
                Supabase Email Table Not Initialized Yet
              </p>
              <p className="text-xs text-amber-800 dark:text-amber-300 mt-0.5">
                Run <code className="font-mono">supabase/admin_emails_setup.sql</code> in your Supabase SQL Editor and deploy the single <code className="font-mono">resend-email</code> Edge Function to start sending and receiving emails.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSubTab('setup')}
            className="inline-flex items-center justify-center rounded-md bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold h-9 px-4 shrink-0"
          >
            Open Setup Guide
          </button>
        </div>
      )}

      {loadError && !tableMissing && (
        <div className="rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-3.5 text-xs text-red-700 dark:text-red-300">
          {loadError}
        </div>
      )}

      {/* INBOX & SENT SPLIT-PANE */}
      {(subTab === 'inbox' || subTab === 'sent') && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left Message List */}
          <div className="lg:col-span-5 rounded-lg border bg-card shadow-sm flex flex-col overflow-hidden min-h-[440px]">
            <div className="p-3 border-b bg-muted/30">
              <div className="relative">
                <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search ${subTab === 'inbox' ? 'incoming' : 'sent'} emails...`}
                  className="flex h-9 w-full rounded-md border border-input bg-background pl-9 pr-3 text-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>
            </div>

            {loading && visibleList.length === 0 ? (
              <div className="flex-1 flex items-center justify-center p-8 text-sm text-muted-foreground gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading messages...
              </div>
            ) : visibleList.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                <Mail className="h-9 w-9 text-muted-foreground/60 mb-2.5" />
                <p className="text-sm font-semibold">
                  {subTab === 'inbox' ? 'No incoming emails yet' : 'No sent emails yet'}
                </p>
                <p className="text-xs text-muted-foreground mt-1 max-w-xs">
                  {subTab === 'inbox'
                    ? 'Inbound messages routed from Resend to your resend-email Edge Function will appear here automatically.'
                    : 'Messages sent from the Compose tab via Resend will be logged here.'}
                </p>
                <button
                  type="button"
                  onClick={() => setSubTab(subTab === 'inbox' ? 'setup' : 'compose')}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-semibold h-8 px-3.5"
                >
                  {subTab === 'inbox' ? (
                    <>
                      <Code2 className="h-3.5 w-3.5" />
                      Configure Inbound Webhook
                    </>
                  ) : (
                    <>
                      <PenSquare className="h-3.5 w-3.5" />
                      Send First Email
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="divide-y divide-border overflow-y-auto max-h-[540px]">
                {visibleList.map((item) => {
                  const isActive = selectedEmail?.id === item.id;
                  const unread = item.direction === 'inbound' && !item.is_read;
                  const counterparty =
                    item.direction === 'inbound'
                      ? item.from_name || item.from_email
                      : item.to_name || item.to_email;
                  const preview = getReadableBody(item).slice(0, 110);

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectEmail(item)}
                      className={`w-full text-left p-3.5 transition-colors hover:bg-muted/50 ${
                        isActive ? 'bg-red-50/70 dark:bg-red-950/25 border-l-2 border-l-red-600' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          {unread && (
                            <span
                              className="h-2 w-2 rounded-full bg-red-600 shrink-0"
                              aria-label="Unread"
                            />
                          )}
                          <span
                            className={`text-xs truncate ${
                              unread ? 'font-bold text-foreground' : 'font-semibold text-foreground/90'
                            }`}
                          >
                            {counterparty}
                          </span>
                        </div>
                        <span className="text-[11px] text-muted-foreground shrink-0">
                          {formatEmailTimestamp(item.created_at)}
                        </span>
                      </div>
                      <p
                        className={`text-xs mt-1 truncate ${
                          unread ? 'font-bold text-foreground' : 'font-medium text-foreground/80'
                        }`}
                      >
                        {item.subject}
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2">
                        {preview}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Email Reader */}
          <div className="lg:col-span-7 rounded-lg border bg-card shadow-sm flex flex-col min-h-[440px]">
            {!selectedEmail ? (
              <div className="flex-1 flex flex-col items-center justify-center p-10 text-center text-muted-foreground">
                <MailOpen className="h-10 w-10 mb-3 opacity-50" />
                <p className="text-sm font-semibold text-foreground">Select an email to inspect</p>
                <p className="text-xs mt-1">
                  Read incoming messages, reply through Resend, or manage delivery logs.
                </p>
              </div>
            ) : (
              <>
                <div className="p-5 border-b space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                            selectedEmail.direction === 'inbound'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                              : 'bg-blue-100 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300'
                          }`}
                        >
                          {selectedEmail.direction === 'inbound' ? 'Inbound' : 'Sent via Resend'}
                        </span>
                        <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground capitalize">
                          {selectedEmail.status}
                        </span>
                        {selectedEmail.resend_id && (
                          <span className="font-mono text-[10px] text-muted-foreground">
                            ID: {selectedEmail.resend_id}
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-bold text-foreground break-words">
                        {selectedEmail.subject}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleReply(selectedEmail)}
                        className="inline-flex items-center gap-1.5 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-semibold h-8 px-3"
                      >
                        <Reply className="h-3.5 w-3.5" />
                        Reply
                      </button>
                      {selectedEmail.direction === 'inbound' && (
                        <button
                          type="button"
                          onClick={() =>
                            void handleMarkRead(selectedEmail, !selectedEmail.is_read)
                          }
                          className="inline-flex items-center gap-1 rounded-md border border-input bg-background hover:bg-accent text-xs font-medium h-8 px-2.5"
                          title={selectedEmail.is_read ? 'Mark as unread' : 'Mark as read'}
                        >
                          {selectedEmail.is_read ? (
                            <Mail className="h-3.5 w-3.5" />
                          ) : (
                            <MailOpen className="h-3.5 w-3.5" />
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleDeleteEmail(selectedEmail)}
                        className="inline-flex items-center justify-center rounded-md border border-red-200 dark:border-red-900 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 h-8 w-8"
                        title="Delete email"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-muted-foreground pt-1">
                    <p className="truncate">
                      <span className="font-semibold text-foreground">From:</span>{' '}
                      {selectedEmail.from_name
                        ? `${selectedEmail.from_name} <${selectedEmail.from_email}>`
                        : selectedEmail.from_email}
                    </p>
                    <p className="truncate">
                      <span className="font-semibold text-foreground">To:</span>{' '}
                      {selectedEmail.to_name
                        ? `${selectedEmail.to_name} <${selectedEmail.to_email}>`
                        : selectedEmail.to_email}
                    </p>
                    <p>
                      <span className="font-semibold text-foreground">Date:</span>{' '}
                      {formatEmailTimestamp(selectedEmail.created_at)}
                    </p>
                    {selectedEmail.sent_by_admin_email && (
                      <p className="truncate">
                        <span className="font-semibold text-foreground">Admin Operator:</span>{' '}
                        {selectedEmail.sent_by_admin_email}
                      </p>
                    )}
                  </div>
                </div>

                <div className="p-5 flex-1 overflow-y-auto">
                  <div className="rounded-md border bg-muted/25 p-4 text-sm text-foreground whitespace-pre-wrap leading-relaxed break-words">
                    {getReadableBody(selectedEmail)}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* COMPOSE OUTBOUND EMAIL (RESEND) */}
      {subTab === 'compose' && (
        <div className="rounded-lg border bg-card shadow-sm p-6 max-w-3xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b mb-5">
            <div>
              <h3 className="text-lg font-bold flex items-center gap-2">
                <Send className="h-4 w-4 text-red-600" />
                Send Outbound Email via Resend
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Dispatched securely through your unified <code className="font-mono">resend-email</code> Supabase Edge Function and logged to Sent.
              </p>
            </div>
            {inReplyToId && (
              <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                Replying to thread
              </span>
            )}
          </div>

          {sendFeedback && (
            <div
              className={`mb-5 rounded-md border p-3.5 text-xs flex items-start gap-2.5 ${
                sendFeedback.type === 'success'
                  ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300'
                  : 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 text-red-800 dark:text-red-300'
              }`}
            >
              {sendFeedback.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              )}
              <span>{sendFeedback.message}</span>
            </div>
          )}

          <form onSubmit={handleSendEmail} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide block mb-1.5">
                  Quick Select Registered Member
                </label>
                <select
                  value={selectedMemberId}
                  onChange={(e) => handlePickMember(e.target.value)}
                  className={INPUT_CLS}
                >
                  <option value="">-- Enter custom email or pick a member --</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.profile.fullName} ({m.profile.email})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide block mb-1.5">
                  Institutional Template
                </label>
                <select
                  defaultValue="blank"
                  onChange={(e) => handleApplyTemplate(e.target.value)}
                  className={INPUT_CLS}
                >
                  {EMAIL_TEMPLATES.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold block mb-1.5">
                From Address (Verified Resend Domain) <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                value={fromAddress}
                onChange={(e) => setFromAddress(e.target.value)}
                placeholder="Valtier Support <support@yourdomain.com>"
                className={INPUT_CLS}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold block mb-1.5">
                  Recipient Email <span className="text-red-600">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={toEmail}
                  onChange={(e) => setToEmail(e.target.value)}
                  placeholder="client@example.com"
                  className={INPUT_CLS}
                />
              </div>

              <div>
                <label className="text-xs font-semibold block mb-1.5">
                  Recipient Name (Optional)
                </label>
                <input
                  type="text"
                  value={toName}
                  onChange={(e) => setToName(e.target.value)}
                  placeholder="e.g. Elena Vance"
                  className={INPUT_CLS}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="text-xs font-semibold block mb-1.5">
                  Subject <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={200}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Subject line..."
                  className={INPUT_CLS}
                />
              </div>

              <div>
                <label className="text-xs font-semibold block mb-1.5">
                  Reply-To (Optional)
                </label>
                <input
                  type="email"
                  value={replyTo}
                  onChange={(e) => setReplyTo(e.target.value)}
                  placeholder="support@yourdomain.com"
                  className={INPUT_CLS}
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold block mb-1.5">
                Message Body <span className="text-red-600">*</span>
              </label>
              <textarea
                rows={9}
                required
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                placeholder="Write your message to the client. Valtier Financial Group branding and formatting will be wrapped automatically by the Edge Function."
                className={TEXTAREA_CLS}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <p className="text-[11px] text-muted-foreground">
                Verified admin JWT required server-side before Resend dispatches the email.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setToEmail('');
                    setToName('');
                    setReplyTo('');
                    setSubject('');
                    setBodyText('');
                    setInReplyToId(null);
                    setSelectedMemberId('');
                    setSendFeedback(null);
                  }}
                  className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent h-10 px-4 text-xs font-medium"
                >
                  Clear
                </button>
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white h-10 px-5 text-xs font-semibold shadow-sm"
                >
                  {sending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Sending via Resend...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Send Email
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* MANUAL SUPABASE + RESEND EDGE FUNCTION DEPLOYMENT GUIDE */}
      {subTab === 'setup' && (
        <div className="space-y-4 max-w-4xl">
          <div className="rounded-lg border bg-card p-5 shadow-sm space-y-4">
            <div>
              <h3 className="text-base font-bold">
                Manual Supabase &amp; Resend Deployment Checklist
              </h3>
              <p className="text-xs text-muted-foreground mt-1">
                All SQL and Deno Edge Function source files are already included in your repository under <code className="font-mono">supabase/</code> so you can review and deploy them manually on Supabase.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="rounded-md border p-3.5 bg-muted/25 space-y-1">
                <p className="font-bold text-foreground">1. Database Table &amp; RLS</p>
                <p className="font-mono text-[11px] text-red-600 dark:text-red-400">
                  supabase/admin_emails_setup.sql
                </p>
                <p className="text-muted-foreground">
                  Run once in Supabase SQL Editor to create <code className="font-mono">public.admin_emails</code> with strict admin-only RLS and Realtime enabled.
                </p>
              </div>

              <div className="rounded-md border p-3.5 bg-muted/25 space-y-1">
                <p className="font-bold text-foreground">2. Single Unified Edge Function (1 API Secret)</p>
                <p className="font-mono text-[11px] text-red-600 dark:text-red-400">
                  supabase/functions/resend-email/index.ts
                </p>
                <p className="text-muted-foreground">
                  Uses only <code className="font-mono">RESEND_API_KEY</code>. Sends outbound admin emails (JWT + active admin verified) and receives Resend <code className="font-mono">email.received</code> webhooks (verified directly against Resend API).
                </p>
              </div>
            </div>

            {/* CLI Commands */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold">Supabase CLI Secret &amp; Deploy Commands</p>
                <button
                  type="button"
                  onClick={() => void handleCopy('cli', SETUP_CLI_SNIPPET)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-input bg-background hover:bg-accent text-xs font-medium h-7 px-2.5"
                >
                  {copiedKey === 'cli' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Commands
                    </>
                  )}
                </button>
              </div>
              <pre className="rounded-md bg-slate-950 text-slate-100 p-4 text-xs font-mono overflow-x-auto leading-relaxed">
                {SETUP_CLI_SNIPPET}
              </pre>
            </div>

            {/* Resend Webhook URL */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold">
                  Resend Inbound Webhook Endpoint (Event: <code className="font-mono">email.received</code>)
                </p>
                <button
                  type="button"
                  onClick={() => void handleCopy('webhook', inboundWebhookUrl)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-input bg-background hover:bg-accent text-xs font-medium h-7 px-2.5"
                >
                  {copiedKey === 'webhook' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy URL
                    </>
                  )}
                </button>
              </div>
              <div className="rounded-md border bg-muted/40 px-3.5 py-2.5 font-mono text-xs break-all">
                {inboundWebhookUrl}
              </div>
              <p className="text-[11px] text-muted-foreground">
                In Resend Dashboard → Receiving / Webhooks, enable Receiving on your verified domain, add a webhook for <code className="font-mono">email.received</code>, and paste the URL above. No extra webhook secret is required—the Edge Function verifies every received <code className="font-mono">email_id</code> directly with Resend using your single <code className="font-mono">RESEND_API_KEY</code>.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
