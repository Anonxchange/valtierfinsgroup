import { FormEvent, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Building,
  Check,
  CheckCheck,
  CheckCircle,
  ChevronDown,
  Clock,
  Copy,
  CreditCard,
  Eye,
  EyeOff,
  FileQuestion,
  FileText,
  Headphones,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  Phone,
  Search,
  Send,
  Shield,
  ShieldCheck,
  User,
} from 'lucide-react';
import {
  BankAccount,
  BankTransaction,
  VALTIER_ROUTING_NUMBER,
  VALTIER_SWIFT,
  formatCurrency,
  MemberProfile,
  PortalNotification,
  SupportTicket,
} from '../types/banking';
import { PageId } from '../types/routes';

interface NotificationsViewProps {
  notifications: PortalNotification[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
}

export function NotificationsView({
  notifications,
  onMarkRead,
  onMarkAllRead,
}: NotificationsViewProps) {
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="w-full min-w-0 max-w-full pt-14 md:pt-0">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div className="min-w-0">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Bell className="h-5 w-5 shrink-0" />
            Notifications
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            {unreadCount} unread {unreadCount === 1 ? 'notification' : 'notifications'}
          </p>
        </div>
        <button
          type="button"
          disabled={unreadCount === 0}
          onClick={onMarkAllRead}
          className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-xs sm:text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3 w-fit"
        >
          <CheckCheck className="h-4 w-4" />
          Mark All as Read
        </button>
      </div>

      <div className="bg-card p-3 md:p-6 rounded-xl shadow-sm border border-border overflow-hidden">
        {notifications.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            <Bell className="h-8 w-8 mx-auto mb-2 text-muted-foreground/50" />
            You have no notifications yet.
          </div>
        ) : (
          <>
            {/* Compact mobile list */}
            <div className="md:hidden space-y-3">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`rounded-lg border border-border p-3 min-w-0 ${
                    n.read ? 'bg-background' : 'bg-blue-50 dark:bg-blue-900/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    {n.read ? (
                      <span className="rounded-full border px-2 py-0.5 text-xs font-semibold border-transparent bg-secondary text-secondary-foreground inline-flex items-center gap-1 shrink-0">
                        <CheckCheck className="h-3 w-3" />
                        Read
                      </span>
                    ) : (
                      <span className="rounded-full border px-2 py-0.5 text-xs font-semibold border-transparent bg-primary text-primary-foreground inline-flex items-center gap-1 shrink-0">
                        <Bell className="h-3 w-3" />
                        Unread
                      </span>
                    )}
                    <span className="text-xs text-muted-foreground truncate">{n.date}</span>
                  </div>
                  <p className="text-sm font-semibold break-words">{n.title}</p>
                  <p className="text-xs text-muted-foreground mt-1 break-words">{n.message}</p>
                  {!n.read && (
                    <div className="mt-2 pt-2 border-t border-border flex justify-end">
                      <button
                        type="button"
                        onClick={() => onMarkRead(n.id)}
                        className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap text-xs font-medium transition-colors border border-input bg-background hover:bg-accent hover:text-accent-foreground h-8 rounded-md px-2.5"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Mark Read
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="min-w-full divide-y divide-border">
                <thead className="bg-muted">
                  <tr>
                    <th
                      scope="col"
                      className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider"
                    >
                      Status
                    </th>
                    <th
                      scope="col"
                      className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider"
                    >
                      Title
                    </th>
                    <th
                      scope="col"
                      className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider"
                    >
                      Message
                    </th>
                    <th
                      scope="col"
                      className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider"
                    >
                      Date
                    </th>
                    <th
                      scope="col"
                      className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider"
                    >
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-card divide-y divide-border">
                  {notifications.map((n) => (
                    <tr
                      key={n.id}
                      className={n.read ? '' : 'bg-blue-50 dark:bg-blue-900/10 font-medium'}
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        {n.read ? (
                          <div className="rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors border-transparent bg-secondary text-secondary-foreground flex items-center gap-1 w-fit">
                            <CheckCheck className="h-3 w-3" />
                            Read
                          </div>
                        ) : (
                          <div className="rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors border-transparent bg-primary text-primary-foreground flex items-center gap-1 w-fit">
                            <Bell className="h-3 w-3" />
                            Unread
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">{n.title}</td>
                      <td className="px-6 py-4 text-sm text-muted-foreground">{n.message}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-muted-foreground">
                        {n.date}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {n.read ? (
                          <span className="text-xs text-muted-foreground">Read</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onMarkRead(n.id)}
                            className="inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium ring-offset-background transition-colors border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3"
                          >
                            <Check className="mr-2 h-4 w-4" />
                            Mark as Read
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

interface ProfileViewProps {
  profile: MemberProfile;
  accounts: BankAccount[];
  onUpdateProfile: (updates: Partial<MemberProfile>) => void;
  onUpdatePassword?: (newPassword: string) => Promise<string | null>;
  onLogout: () => void;
}

export function ProfileView({
  profile,
  accounts,
  onUpdateProfile,
  onUpdatePassword,
  onLogout,
}: ProfileViewProps) {
  const [activeTab, setActiveTab] = useState<'profile' | 'security' | 'accounts'>('profile');
  const [isEditing, setIsEditing] = useState(false);

  const [fullName, setFullName] = useState(profile.fullName);
  const [phone, setPhone] = useState(profile.phone);
  const [address, setAddress] = useState(profile.addressLine1);
  const [dob, setDob] = useState(profile.dateOfBirth);

  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pwdMessage, setPwdMessage] = useState<string | null>(null);
  const [pwdError, setPwdError] = useState<string | null>(null);
  const [pwdSaving, setPwdSaving] = useState(false);

  // Transfer PIN state
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinMessage, setPinMessage] = useState<string | null>(null);
  const [pinError, setPinError] = useState<string | null>(null);

  const hasMinLen = newPwd.length >= 8;
  const hasNumber = /\d/.test(newPwd);
  const pwdsMatch = newPwd.length > 0 && newPwd === confirmPwd;
  const canUpdatePwd = Boolean(currentPwd) && hasMinLen && hasNumber && pwdsMatch && !pwdSaving;

  const initialLetter = (profile.fullName || 'V').charAt(0).toUpperCase();

  const handleSaveProfile = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = fullName.trim() || profile.fullName;
    const parts = trimmed.split(' ');
    onUpdateProfile({
      fullName: trimmed,
      firstName: parts[0] || profile.firstName,
      lastName: parts.slice(1).join(' ') || profile.lastName,
      phone: phone.trim(),
      addressLine1: address.trim(),
      dateOfBirth: dob,
    });
    setIsEditing(false);
  };

  const handleUpdatePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!canUpdatePwd) return;
    setPwdError(null);
    setPwdMessage(null);
    setPwdSaving(true);
    try {
      if (onUpdatePassword) {
        const err = await onUpdatePassword(newPwd);
        if (err) {
          setPwdError(err);
          return;
        }
      }
      setCurrentPwd('');
      setNewPwd('');
      setConfirmPwd('');
      setPwdMessage('Your password has been updated securely.');
      setTimeout(() => setPwdMessage(null), 4000);
    } finally {
      setPwdSaving(false);
    }
  };

  const handleUpdateTransferPin = (e: FormEvent) => {
    e.preventDefault();
    setPinError(null);
    setPinMessage(null);
    if (profile.transferPin && currentPin.trim() !== profile.transferPin) {
      setPinError('Current Transfer PIN does not match our records.');
      return;
    }
    if (!/^\d{4,6}$/.test(newPin.trim())) {
      setPinError('New Transfer PIN must be 4 to 6 numeric digits.');
      return;
    }
    if (newPin.trim() !== confirmPin.trim()) {
      setPinError('New Transfer PIN and confirmation do not match.');
      return;
    }
    onUpdateProfile({ transferPin: newPin.trim() });
    setCurrentPin('');
    setNewPin('');
    setConfirmPin('');
    setPinMessage('Your Transfer Authorization PIN has been updated.');
    setTimeout(() => setPinMessage(null), 4000);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12 pt-14 md:pt-0">
      <div className="rounded-lg bg-card text-card-foreground border shadow-sm overflow-hidden">
        <div className="h-28 bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 relative" />
        <div className="p-6 pt-0 relative px-6 pb-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-end justify-between -mt-14 mb-4 gap-4">
            <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4 text-center sm:text-left">
              <div className="relative w-24 h-24 rounded-full ring-4 ring-background overflow-hidden bg-muted flex items-center justify-center flex-shrink-0 shadow-lg">
                <div className="w-full h-full bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center text-emerald-700 dark:text-emerald-400 font-bold text-2xl">
                  {initialLetter}
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 justify-center sm:justify-start flex-wrap">
                  <h1 className="text-2xl font-bold tracking-tight">{profile.fullName}</h1>
                  <div className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300">
                    Active Client
                  </div>
                </div>
                <p className="text-xs text-muted-foreground flex items-center justify-center sm:justify-start gap-1">
                  <Mail className="h-3.5 w-3.5" />
                  {profile.email}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium border bg-background h-9 rounded-md px-3 text-red-600 border-red-200 hover:bg-red-50 dark:hover:bg-red-950/40"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Sign Out
            </button>
          </div>
        </div>
      </div>

      <div dir="ltr" data-orientation="horizontal" className="space-y-6">
        <div
          role="tablist"
          aria-orientation="horizontal"
          className="h-10 items-center justify-center rounded-md text-muted-foreground grid grid-cols-3 w-full bg-muted/60 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'profile'}
            onClick={() => setActiveTab('profile')}
            className={`justify-center whitespace-nowrap rounded-sm py-1.5 font-medium transition-all flex items-center gap-1 text-xs sm:text-sm px-1 sm:px-3 ${
              activeTab === 'profile' ? 'bg-background text-foreground shadow-sm' : ''
            }`}
          >
            <User className="h-4 w-4 flex-shrink-0" />
            <span className="hidden sm:inline">Profile Details</span>
            <span className="sm:hidden">Profile</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'security'}
            onClick={() => setActiveTab('security')}
            className={`justify-center whitespace-nowrap rounded-sm py-1.5 font-medium transition-all flex items-center gap-1 text-xs sm:text-sm px-1 sm:px-3 ${
              activeTab === 'security' ? 'bg-background text-foreground shadow-sm' : ''
            }`}
          >
            <Shield className="h-4 w-4 flex-shrink-0" />
            <span className="hidden sm:inline">Security &amp; PIN</span>
            <span className="sm:hidden">Security</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'accounts'}
            onClick={() => setActiveTab('accounts')}
            className={`justify-center whitespace-nowrap rounded-sm py-1.5 font-medium transition-all flex items-center gap-1 text-xs sm:text-sm px-1 sm:px-3 ${
              activeTab === 'accounts' ? 'bg-background text-foreground shadow-sm' : ''
            }`}
          >
            <CreditCard className="h-4 w-4 flex-shrink-0" />
            <span>Accounts</span>
          </button>
        </div>

        {activeTab === 'profile' && (
          <div role="tabpanel" className="mt-2 space-y-6">
            <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
              <div className="p-6 flex flex-row items-center justify-between space-y-0 pb-4">
                <div>
                  <div className="text-2xl font-semibold leading-none tracking-tight">
                    Personal Information
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Manage your contact and identification details
                  </div>
                </div>
                {!isEditing && (
                  <button
                    type="button"
                    onClick={() => {
                      setFullName(profile.fullName);
                      setPhone(profile.phone);
                      setAddress(profile.addressLine1);
                      setDob(profile.dateOfBirth);
                      setIsEditing(true);
                    }}
                    className="inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3"
                  >
                    Edit Profile
                  </button>
                )}
              </div>

              <div className="p-6 pt-0">
                {!isEditing ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                    <div className="space-y-1 p-3 rounded-lg bg-muted/30">
                      <span className="text-xs text-muted-foreground block">Username</span>
                      <span className="font-semibold text-foreground">{profile.username}</span>
                    </div>
                    <div className="space-y-1 p-3 rounded-lg bg-muted/30">
                      <span className="text-xs text-muted-foreground block">Email Address</span>
                      <span className="font-semibold text-foreground">{profile.email}</span>
                    </div>
                    <div className="space-y-1 p-3 rounded-lg bg-muted/30">
                      <span className="text-xs text-muted-foreground block">Full Name</span>
                      <span className="font-semibold text-foreground">{profile.fullName}</span>
                    </div>
                    <div className="space-y-1 p-3 rounded-lg bg-muted/30">
                      <span className="text-xs text-muted-foreground block">Client Number</span>
                      <span className="font-semibold font-mono text-foreground">
                        {profile.clientNumber}
                      </span>
                    </div>
                    <div className="space-y-1 p-3 rounded-lg bg-muted/30">
                      <span className="text-xs text-muted-foreground block">Phone Number</span>
                      <span className="font-semibold text-foreground">
                        {profile.phone || 'Not set'}
                      </span>
                    </div>
                    <div className="space-y-1 p-3 rounded-lg bg-muted/30">
                      <span className="text-xs text-muted-foreground block">
                        Residential Address
                      </span>
                      <span className="font-semibold text-foreground">
                        {profile.addressLine1 || 'Not set'}
                      </span>
                    </div>
                    <div className="space-y-1 p-3 rounded-lg bg-muted/30">
                      <span className="text-xs text-muted-foreground block">Date of Birth</span>
                      <span className="font-semibold text-foreground">
                        {profile.dateOfBirth || 'Not set'}
                      </span>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSaveProfile} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-muted-foreground">
                          Full Name
                        </label>
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-muted-foreground">
                          Phone Number
                        </label>
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+1 (555) 123-4567"
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-muted-foreground">
                          Residential Address
                        </label>
                        <input
                          type="text"
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-muted-foreground">
                          Date of Birth
                        </label>
                        <input
                          type="date"
                          value={dob}
                          onChange={(e) => setDob(e.target.value)}
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setIsEditing(false)}
                        className="inline-flex items-center justify-center rounded-md border border-input bg-background hover:bg-accent h-9 px-4 text-sm font-medium"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="inline-flex items-center justify-center rounded-md bg-emerald-600 hover:bg-emerald-700 text-white h-9 px-4 text-sm font-medium"
                      >
                        Save Changes
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'security' && (
          <div role="tabpanel" className="mt-2 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-6">
                <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
                  <div className="flex flex-col space-y-1.5 p-6">
                    <div className="flex items-center gap-2">
                      <KeyRound className="h-5 w-5 text-emerald-600" />
                      <div className="text-2xl font-semibold leading-none tracking-tight">
                        Change Password
                      </div>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Ensure your account is using a strong, unique password to maintain digital
                      banking security.
                    </div>
                  </div>
                  <div className="p-6 pt-0">
                    {pwdMessage && (
                      <div className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/40 dark:border-emerald-800 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-300">
                        {pwdMessage}
                      </div>
                    )}
                    {pwdError && (
                      <div className="mb-4 rounded-md border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800 px-3 py-2 text-sm text-red-700 dark:text-red-300">
                        {pwdError}
                      </div>
                    )}
                    <form onSubmit={handleUpdatePassword} className="space-y-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold uppercase text-muted-foreground">
                          Current Password
                        </label>
                        <div className="relative">
                          <input
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base md:text-sm pr-10"
                            placeholder="Enter current password"
                            required
                            type={showCurrent ? 'text' : 'password'}
                            value={currentPwd}
                            onChange={(e) => setCurrentPwd(e.target.value)}
                          />
                          <button
                            type="button"
                            onClick={() => setShowCurrent((v) => !v)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                          >
                            {showCurrent ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold uppercase text-muted-foreground">
                          New Password
                        </label>
                        <div className="relative">
                          <input
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base md:text-sm pr-10"
                            placeholder="At least 8 characters"
                            required
                            type={showNew ? 'text' : 'password'}
                            value={newPwd}
                            onChange={(e) => setNewPwd(e.target.value)}
                          />
                          <button
                            type="button"
                            onClick={() => setShowNew((v) => !v)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                          >
                            {showNew ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold uppercase text-muted-foreground">
                          Confirm New Password
                        </label>
                        <div className="relative">
                          <input
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base md:text-sm pr-10"
                            placeholder="Re-enter new password"
                            required
                            type={showConfirm ? 'text' : 'password'}
                            value={confirmPwd}
                            onChange={(e) => setConfirmPwd(e.target.value)}
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirm((v) => !v)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                          >
                            {showConfirm ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="p-3 bg-muted/40 rounded-lg space-y-1.5 text-xs text-muted-foreground">
                        <div className="flex items-center gap-2">
                          <CheckCircle
                            className={`h-3.5 w-3.5 ${
                              hasMinLen ? 'text-emerald-600' : 'text-muted-foreground/50'
                            }`}
                          />
                          <span className={hasMinLen ? 'text-emerald-700 dark:text-emerald-400' : ''}>
                            At least 8 characters
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <CheckCircle
                            className={`h-3.5 w-3.5 ${
                              hasNumber ? 'text-emerald-600' : 'text-muted-foreground/50'
                            }`}
                          />
                          <span className={hasNumber ? 'text-emerald-700 dark:text-emerald-400' : ''}>
                            Contains at least one number (0-9)
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <CheckCircle
                            className={`h-3.5 w-3.5 ${
                              pwdsMatch ? 'text-emerald-600' : 'text-muted-foreground/50'
                            }`}
                          />
                          <span className={pwdsMatch ? 'text-emerald-700 dark:text-emerald-400' : ''}>
                            Passwords match
                          </span>
                        </div>
                      </div>

                      <button
                        className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm h-10 px-4 w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2.5 disabled:opacity-50"
                        type="submit"
                        disabled={!canUpdatePwd}
                      >
                        Update Password
                      </button>
                    </form>
                  </div>
                </div>

                {/* Transfer Authorization PIN Card */}
                <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
                  <div className="flex flex-col space-y-1.5 p-6">
                    <div className="flex items-center gap-2">
                      <Lock className="h-5 w-5 text-emerald-600" />
                      <div className="text-xl font-semibold leading-none tracking-tight">
                        Transfer Authorization PIN
                      </div>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Your 4–6 digit PIN is required to authorize international and high-value wire
                      transfers.
                    </div>
                  </div>
                  <div className="p-6 pt-0">
                    {pinMessage && (
                      <div className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/40 dark:border-emerald-800 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-300">
                        {pinMessage}
                      </div>
                    )}
                    {pinError && (
                      <div className="mb-4 rounded-md border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800 px-3 py-2 text-sm text-red-700 dark:text-red-300">
                        {pinError}
                      </div>
                    )}
                    <form onSubmit={handleUpdateTransferPin} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold uppercase text-muted-foreground">
                            Current PIN
                          </label>
                          <input
                            type="password"
                            inputMode="numeric"
                            maxLength={6}
                            required
                            value={currentPin}
                            onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, ''))}
                            placeholder="••••"
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-mono"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold uppercase text-muted-foreground">
                            New PIN
                          </label>
                          <input
                            type="password"
                            inputMode="numeric"
                            maxLength={6}
                            required
                            value={newPin}
                            onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                            placeholder="4–6 digits"
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-mono"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold uppercase text-muted-foreground">
                            Confirm PIN
                          </label>
                          <input
                            type="password"
                            inputMode="numeric"
                            maxLength={6}
                            required
                            value={confirmPin}
                            onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                            placeholder="Re-enter PIN"
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-mono"
                          />
                        </div>
                      </div>
                      <button
                        type="submit"
                        className="inline-flex items-center justify-center gap-2 rounded-md text-sm h-10 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        Update Transfer PIN
                      </button>
                    </form>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-6">
                <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
                  <div className="flex flex-col space-y-1.5 p-6">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="h-5 w-5 text-emerald-600" />
                      <div className="font-semibold tracking-tight text-base">
                        Account Security Status
                      </div>
                    </div>
                    <div className="text-muted-foreground text-xs">
                      Security safeguards active on your profile
                    </div>
                  </div>
                  <div className="p-6 pt-0 space-y-4 text-xs">
                    <div className="flex items-start gap-3 p-3 rounded-lg border bg-card">
                      <CheckCircle className="h-5 w-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-semibold text-foreground">Encrypted Authentication</h4>
                        <p className="text-muted-foreground mt-0.5">
                          Your credentials are protected with industry-standard password hashing and
                          256-bit TLS transport encryption.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-3 rounded-lg border bg-card">
                      <CheckCircle className="h-5 w-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-semibold text-foreground">Security Activity Alerts</h4>
                        <p className="text-muted-foreground mt-0.5">
                          Real-time alerts are delivered to your portal whenever deposits, wires,
                          card actions, or account status changes occur.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-3 rounded-lg border bg-card">
                      <Lock className="h-5 w-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-semibold text-foreground">Transfer PIN Protection</h4>
                        <p className="text-muted-foreground mt-0.5">
                          Active ({profile.transferPin ? 'Configured' : 'Set PIN'}). Required for
                          wire transfers and high-value disbursements.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'accounts' && (
          <div role="tabpanel" className="mt-2 space-y-6">
            <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
              <div className="flex flex-col space-y-1.5 p-6">
                <div className="text-2xl font-semibold leading-none tracking-tight">
                  My Bank Accounts
                </div>
                <div className="text-sm text-muted-foreground">
                  All linked checking, savings, business, and investment accounts
                </div>
              </div>
              <div className="p-6 pt-0">
                <div className="overflow-x-auto">
                  <div className="relative w-full overflow-auto">
                    <table className="w-full caption-bottom text-sm">
                      <thead className="[&_tr]:border-b">
                        <tr className="border-b transition-colors hover:bg-muted/50">
                          <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                            Account
                          </th>
                          <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                            Account Number
                          </th>
                          <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                            Status
                          </th>
                          <th className="h-12 px-4 align-middle font-medium text-muted-foreground text-right">
                            Current Balance
                          </th>
                        </tr>
                      </thead>
                      <tbody className="[&_tr:last-child]:border-0">
                        {accounts.map((acc) => (
                          <tr
                            key={acc.id}
                            className="border-b transition-colors hover:bg-muted/50"
                          >
                            <td className="p-4 align-middle font-medium">
                              <div>{acc.name}</div>
                              <div className="text-xs text-muted-foreground">{acc.type}</div>
                            </td>
                            <td className="p-4 align-middle font-mono">
                              •••• {acc.accountNumber.slice(-4)}
                            </td>
                            <td className="p-4 align-middle">
                              <span
                                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                  acc.status === 'Frozen'
                                    ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                                    : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                                }`}
                              >
                                {acc.status}
                              </span>
                              {acc.status === 'Frozen' && acc.freezeReason && (
                                <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                                  {acc.freezeReason}
                                </p>
                              )}
                            </td>
                            <td className="p-4 align-middle text-right font-semibold text-emerald-700 dark:text-emerald-400">
                              {formatCurrency(acc.balance)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface SupportViewProps {
  profile: MemberProfile;
  accounts: BankAccount[];
  transactions: BankTransaction[];
  tickets: SupportTicket[];
  onNavigate?: (page: PageId) => void;
  onSubmitTicket: (payload: {
    name: string;
    email: string;
    phone: string;
    category: string;
    priority: 'Normal' | 'Urgent';
    subject: string;
    message: string;
  }) => string | void;
}

interface HelpFaqItem {
  category:
    | 'Deposits & Pending'
    | 'Transfers & Wires'
    | 'Cards'
    | 'Security & PIN'
    | 'Accounts & Compliance';
  q: string;
  a: string;
}

const FAQ_CATEGORIES = [
  'All',
  'Deposits & Pending',
  'Transfers & Wires',
  'Cards',
  'Security & PIN',
  'Accounts & Compliance',
] as const;

const FAQS: HelpFaqItem[] = [
  {
    category: 'Deposits & Pending',
    q: 'Why is my deposit, withdrawal, or wire transfer showing as Pending?',
    a: 'All incoming deposits (Bank Wire, ACH, Check, and Crypto) as well as external withdrawals, bill payments, and international wires undergo standard clearing and settlement verification before posting to your available balance. You can monitor live status updates on the Pending page.',
  },
  {
    category: 'Deposits & Pending',
    q: 'Where do I find my account number, IBAN, routing number, and SWIFT code?',
    a: 'Open the Deposit page from the sidebar to view and copy your live Account Number, ABA Routing Number (251480576), IBAN, and SWIFT/BIC code (VLTGUS33), or select any active crypto deposit wallet listed there.',
  },
  {
    category: 'Deposits & Pending',
    q: 'What if a transaction is declined?',
    a: 'If a deposit, withdrawal, or transfer is declined during clearing, the exact decline reason is displayed directly alongside the transaction in your Dashboard, Transaction History, and Notifications. Submit a case below if you would like a specialist to review it.',
  },
  {
    category: 'Transfers & Wires',
    q: 'How long does an international SWIFT wire transfer take?',
    a: 'Domestic wires typically settle on the same business day, while international SWIFT transfers generally clear within 1 to 3 business days depending on intermediary correspondent banks and destination currency corridors.',
  },
  {
    category: 'Transfers & Wires',
    q: 'How do I dispute a transaction or trace a missing wire?',
    a: 'Use the "Dispute a Transaction" or "Deposit & Wire Trace" quick action above to attach the specific transaction ID and reference number directly to an Urgent case for our Disputes & Settlements desk.',
  },
  {
    category: 'Cards',
    q: 'How long does a virtual Visa or Mastercard application take?',
    a: 'New virtual card applications appear immediately on your Cards page with a Pending status while card issuance and risk screening complete. Once activated, you can reveal card details or freeze/unfreeze the card anytime.',
  },
  {
    category: 'Cards',
    q: 'What should I do if my card is compromised or shows unauthorized charges?',
    a: 'Open the Cards page immediately and click Freeze Card to block all new transactions. Then use the "Report Fraud / Lost Card" shortcut above or call our 24/7 Fraud Desk at +1 (656) 587-7247.',
  },
  {
    category: 'Security & PIN',
    q: 'How do I update my password or Transfer Authorization PIN?',
    a: 'Open Profile in the sidebar and select the Security & PIN tab. From there you can change your login password and update your 4–6 digit Transfer Authorization PIN at any time.',
  },
  {
    category: 'Accounts & Compliance',
    q: 'Why is one of my accounts frozen, and how do I restore access?',
    a: 'Accounts may be temporarily frozen for security protection or compliance review. The exact reason is displayed on your Dashboard and Accounts page. Click "Submit Account Review Appeal" in this Help Center to request reactivation.',
  },
  {
    category: 'Accounts & Compliance',
    q: 'How do I complete KYC (Identity) verification?',
    a: 'Navigate to KYC Verification in the sidebar, enter your residential details, and upload clear images of the front and back of your government-issued photo ID.',
  },
];

export function SupportView({
  profile,
  accounts,
  transactions,
  tickets,
  onNavigate,
  onSubmitTicket,
}: SupportViewProps) {
  const formRef = useRef<HTMLDivElement | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [faqCategory, setFaqCategory] = useState<(typeof FAQ_CATEGORIES)[number]>('All');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Ticket Form state
  const [name, setName] = useState(profile.fullName);
  const [email, setEmail] = useState(profile.email);
  const [phone, setPhone] = useState(profile.phone);
  const [category, setCategory] = useState('General Inquiry');
  const [priority, setPriority] = useState<'Normal' | 'Urgent'>('Normal');
  const [relatedTxId, setRelatedTxId] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  // Ticket Tracker state
  const [ticketFilter, setTicketFilter] = useState<'ALL' | 'Open' | 'In Review' | 'Resolved'>(
    'ALL'
  );
  const [expandedTicketId, setExpandedTicketId] = useState<string | null>(tickets[0]?.id ?? null);

  const frozenAccounts = accounts.filter((a) => a.status === 'Frozen');
  const primaryAccount = accounts[0];

  const handleCopy = (key: string, value: string) => {
    try {
      void navigator.clipboard?.writeText(value);
    } catch {
      // Ignore clipboard failures in restricted environments
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const prefillCase = (opts: {
    category: string;
    priority: 'Normal' | 'Urgent';
    subject: string;
    message: string;
  }) => {
    setCategory(opts.category);
    setPriority(opts.priority);
    setSubject(opts.subject);
    setMessage(opts.message);
    setSubmittedRef(null);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectRelatedTx = (txId: string) => {
    setRelatedTxId(txId);
    const tx = transactions.find((t) => t.id === txId);
    if (!tx) return;
    const summaryLine = `Transaction ${tx.id} (${tx.reference || 'No Ref'}) · ${tx.description} · ${formatCurrency(Math.abs(tx.amount))} · ${tx.date} · Status: ${tx.status}`;
    setMessage((prev) =>
      prev.includes(tx.id) ? prev : `${summaryLine}\n\nDetails: ${prev}`.trim()
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    const selectedTx = relatedTxId ? transactions.find((t) => t.id === relatedTxId) : undefined;
    const enrichedMessage =
      selectedTx && !message.includes(selectedTx.id)
        ? `[Related Tx: ${selectedTx.id} | ${formatCurrency(Math.abs(selectedTx.amount))} | ${selectedTx.date}]\n${message.trim()}`
        : message.trim();

    const createdId = onSubmitTicket({
      name: name.trim() || profile.fullName,
      email: email.trim() || profile.email,
      phone: phone.trim(),
      category,
      priority,
      subject: subject.trim(),
      message: enrichedMessage,
    });
    setSubmittedRef(typeof createdId === 'string' ? createdId : 'Submitted');
    setSubject('');
    setMessage('');
    setRelatedTxId('');
    setPriority('Normal');
  };

  const filteredFaqs = FAQS.filter((item) => {
    if (faqCategory !== 'All' && item.category !== faqCategory) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.q.toLowerCase().includes(q) ||
      item.a.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q)
    );
  });

  const filteredTickets = tickets.filter((t) =>
    ticketFilter === 'ALL' ? true : t.status === ticketFilter
  );

  const inputCls =
    'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:text-sm';
  const selectCls =
    'flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2';

  return (
    <div className="space-y-8 pb-12 max-w-6xl mx-auto pt-14 md:pt-0">
      {/* Hero Banner with Live Help Search */}
      <div className="rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-700 to-cyan-800 p-6 sm:p-8 text-white shadow-xl">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm text-xs font-semibold uppercase tracking-wider mb-3">
            <Headphones className="h-3.5 w-3.5" />
            24/7 Private Client Support &amp; Resolution Desk
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Help &amp; Support Center
          </h1>
          <p className="mt-2 text-emerald-100 text-sm sm:text-base leading-relaxed">
            Search banking guides, dispute a transaction, trace a wire or deposit, appeal an
            account restriction, or track open support cases with Valtier Client Concierge.
          </p>

          <div className="mt-4 relative max-w-xl">
            <Search className="h-4 w-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search routing number, pending deposits, disputes, cards, frozen account..."
              className="w-full h-11 pl-10 pr-4 rounded-xl bg-white text-gray-900 placeholder:text-muted-foreground text-sm shadow-md focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Auto-detected Frozen Account Alert */}
      {frozenAccounts.length > 0 && (
        <div className="rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center shrink-0 text-red-600 dark:text-red-400">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-semibold text-red-800 dark:text-red-300 text-sm">
                Account Restriction Notice ({frozenAccounts.length}{' '}
                {frozenAccounts.length === 1 ? 'Account' : 'Accounts'} Frozen)
              </h3>
              {frozenAccounts.map((acc) => (
                <p key={acc.id} className="text-xs text-red-700 dark:text-red-300 mt-1">
                  <span className="font-semibold">
                    {acc.name} ({acc.maskedNumber}):
                  </span>{' '}
                  {acc.freezeReason || 'Temporarily restricted pending security verification.'}
                </p>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              const summary = frozenAccounts
                .map(
                  (a) =>
                    `${a.name} (${a.maskedNumber})${a.freezeReason ? ` — Reason: ${a.freezeReason}` : ''}`
                )
                .join('; ');
              prefillCase({
                category: 'Account Status & Freeze Appeal',
                priority: 'Urgent',
                subject: `Account Reactivation Review — ${frozenAccounts[0].name} (${frozenAccounts[0].maskedNumber})`,
                message: `I am requesting a compliance review to lift the restriction on my account(s): ${summary}.\n\nAdditional verification details: `,
              });
            }}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-destructive hover:bg-destructive/90 text-destructive-foreground text-xs font-semibold h-9 px-4 shrink-0"
          >
            Submit Account Review Appeal
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Banking Quick Reference Bar */}
      <div className="rounded-xl border bg-card text-card-foreground shadow-sm p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <Building className="h-4 w-4 text-emerald-600" />
            <h2 className="text-sm font-semibold">Banking Reference &amp; Wire Codes</h2>
          </div>
          <span className="text-xs text-muted-foreground">
            Click any value to copy for deposits or support verification
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { key: 'routing', label: 'ABA Routing Number', value: VALTIER_ROUTING_NUMBER },
            { key: 'swift', label: 'SWIFT / BIC Code', value: VALTIER_SWIFT },
            { key: 'client', label: 'Client Number', value: profile.clientNumber },
            {
              key: 'account',
              label: primaryAccount ? `${primaryAccount.name} Account` : 'Primary Account',
              value: primaryAccount ? primaryAccount.maskedNumber : 'Active',
              copyValue: primaryAccount ? primaryAccount.accountNumber : profile.clientNumber,
            },
          ].map((item) => {
            const toCopy = 'copyValue' in item && item.copyValue ? item.copyValue : item.value;
            const isCopied = copiedKey === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleCopy(item.key, toCopy)}
                className="text-left p-3 rounded-lg border bg-muted/30 hover:bg-muted/50 transition-colors flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-[11px] text-muted-foreground">{item.label}</div>
                  <div className="text-sm font-mono font-semibold text-foreground truncate">
                    {item.value}
                  </div>
                </div>
                {isCopied ? (
                  <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Self-Service & One-Click Banking Resolution Actions */}
      <div>
        <div className="mb-3">
          <h2 className="text-lg font-bold">Quick Banking Assistance</h2>
          <p className="text-xs text-muted-foreground">
            Choose a common request to resolve immediately or pre-fill a prioritized support case.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() =>
              prefillCase({
                category: 'Transaction Dispute',
                priority: 'Urgent',
                subject: 'Transaction Dispute / Unauthorized Charge Review',
                message:
                  'Please review the selected transaction below. I would like to initiate a formal dispute and receive an update on resolution timelines.',
              })
            }
            className="text-left rounded-xl border bg-card hover:shadow-md transition-all p-4 flex items-start gap-3"
          >
            <div className="w-10 h-10 rounded-lg bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <div className="font-semibold text-sm text-foreground">Dispute a Transaction</div>
              <p className="text-xs text-muted-foreground mt-1">
                Challenge an unfamiliar, duplicate, or declined charge with transaction ID attached.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              prefillCase({
                category: 'Fraud & Security',
                priority: 'Urgent',
                subject: 'Urgent Security Alert — Card / Account Protection',
                message:
                  'I suspect unauthorized activity or need immediate protection on my card/account. Please contact me with priority verification.',
              })
            }
            className="text-left rounded-xl border bg-card hover:shadow-md transition-all p-4 flex items-start gap-3"
          >
            <div className="w-10 h-10 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <div className="font-semibold text-sm text-foreground">
                Report Fraud or Lost Card
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Escalate directly to our 24/7 Fraud Response Desk (under 2-hour urgent SLA).
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              prefillCase({
                category: 'Deposit & Wire Trace',
                priority: 'Normal',
                subject: 'Deposit / Wire Settlement Trace Request',
                message:
                  'Please provide a settlement trace update for my pending deposit or wire transfer. Sender / Reference details: ',
              })
            }
            className="text-left rounded-xl border bg-card hover:shadow-md transition-all p-4 flex items-start gap-3"
          >
            <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <div className="font-semibold text-sm text-foreground">Trace a Deposit or Wire</div>
              <p className="text-xs text-muted-foreground mt-1">
                Request Fedwire / SWIFT trace confirmation or clearing status on a pending item.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate?.('cards')}
            className="text-left rounded-xl border bg-card hover:shadow-md transition-all p-4 flex items-start gap-3"
          >
            <div className="w-10 h-10 rounded-lg bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
              <CreditCard className="h-5 w-5" />
            </div>
            <div>
              <div className="font-semibold text-sm text-foreground">Freeze or Manage Cards</div>
              <p className="text-xs text-muted-foreground mt-1">
                Instantly freeze an active virtual card or check pending card application status.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate?.('profile')}
            className="text-left rounded-xl border bg-card hover:shadow-md transition-all p-4 flex items-start gap-3"
          >
            <div className="w-10 h-10 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <div className="font-semibold text-sm text-foreground">
                Reset Password &amp; Transfer PIN
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Update login credentials or configure your 4–6 digit Wire Transfer PIN.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate?.('kyc')}
            className="text-left rounded-xl border bg-card hover:shadow-md transition-all p-4 flex items-start gap-3"
          >
            <div className="w-10 h-10 rounded-lg bg-teal-100 dark:bg-teal-950 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="font-semibold text-sm text-foreground">
                Identity Verification (KYC)
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Upload government ID documents or check compliance verification status.
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* 24/7 Priority Channels */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-lg border bg-card text-card-foreground shadow-sm border-emerald-100 dark:border-emerald-950">
          <div className="p-6 flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center flex-shrink-0 text-emerald-600 dark:text-emerald-400">
              <Phone className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">24/7 Phone &amp; Fraud Desk</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Global direct lines</p>
              <div className="mt-2 text-sm font-medium text-emerald-700 dark:text-emerald-400 space-y-0.5">
                <a href="tel:+16565877247" className="block hover:underline">
                  +1 (656) 587-7247
                </a>
                <a href="tel:+447882752978" className="block hover:underline">
                  +44 7882 752978
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-lg border bg-card text-card-foreground shadow-sm border-teal-100 dark:border-teal-950">
          <div className="p-6 flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-teal-100 dark:bg-teal-950 flex items-center justify-center flex-shrink-0 text-teal-600 dark:text-teal-400">
              <Mail className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">Concierge &amp; Compliance</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Verified written support</p>
              <div className="mt-2 text-sm font-medium text-teal-700 dark:text-teal-400 space-y-0.5">
                <a href="mailto:info@valtierfingroup.com" className="hover:underline block">
                  info@valtierfingroup.com
                </a>
                <a
                  href="mailto:customerservice@valtierfingroup.com"
                  className="hover:underline block text-xs"
                >
                  customerservice@valtierfingroup.com
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-lg border bg-card text-card-foreground shadow-sm border-cyan-100 dark:border-cyan-950">
          <div className="p-6 flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-cyan-100 dark:bg-cyan-950 flex items-center justify-center flex-shrink-0 text-cyan-600 dark:text-cyan-400">
              <Clock className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">Service Commitments</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Tracked with real-time alerts</p>
              <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                Urgent fraud &amp; dispute cases receive priority review within 2 hours. Standard
                inquiries are answered within 1 business day.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Two-Column Grid: Case Submission Form + Live Case Tracker & Knowledge Base */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div ref={formRef} className="lg:col-span-7">
          <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
            <div className="flex flex-col space-y-1.5 p-6">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-emerald-600" />
                <div className="text-2xl font-semibold leading-none tracking-tight">
                  Open a Support Case
                </div>
              </div>
              <div className="text-sm text-muted-foreground">
                Submit a secure message to Valtier Client Concierge. Every case is logged with a
                reference number and updates appear directly in your portal.
              </div>
            </div>
            <div className="p-6 pt-0">
              {submittedRef && (
                <div className="mb-4 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 p-4 text-sm text-emerald-800 dark:text-emerald-300 flex items-start gap-3">
                  <CheckCircle className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">
                      Support Case {submittedRef} Logged Successfully
                    </p>
                    <p className="text-xs mt-1">
                      Our specialists have received your message. Track status and replies under
                      &quot;My Support Cases&quot; on the right.
                    </p>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Your Name</label>
                    <input
                      className={inputCls}
                      placeholder="Full legal name"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Email Address</label>
                    <input
                      className={inputCls}
                      placeholder="name@example.com"
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Phone (Optional)</label>
                    <input
                      className={inputCls}
                      placeholder="+1 (555) 000-0000"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Category</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className={selectCls}
                    >
                      <option value="General Inquiry">General Inquiry</option>
                      <option value="Transaction Dispute">Transaction Dispute</option>
                      <option value="Fraud & Security">Fraud &amp; Security</option>
                      <option value="Deposit & Wire Trace">Deposit &amp; Wire Trace</option>
                      <option value="Account Status & Freeze Appeal">
                        Account Status &amp; Freeze Appeal
                      </option>
                      <option value="Account & Balance">Account &amp; Balance</option>
                      <option value="Transfers & Wire">Transfers &amp; Wire</option>
                      <option value="Debit / Virtual Cards">Debit / Virtual Cards</option>
                      <option value="KYC & Verification">KYC &amp; Verification</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Priority</label>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as 'Normal' | 'Urgent')}
                      className={selectCls}
                    >
                      <option value="Normal">Normal</option>
                      <option value="Urgent">Urgent</option>
                    </select>
                  </div>
                </div>

                {transactions.length > 0 && (
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">
                      Attach Related Transaction (Optional)
                    </label>
                    <select
                      value={relatedTxId}
                      onChange={(e) => handleSelectRelatedTx(e.target.value)}
                      className={selectCls}
                    >
                      <option value="">None — General Account Inquiry</option>
                      {transactions.slice(0, 15).map((tx) => (
                        <option key={tx.id} value={tx.id}>
                          {tx.dateShort} · {tx.description} ({tx.amount >= 0 ? '+' : '-'}
                          {formatCurrency(Math.abs(tx.amount))}) [{tx.status}]
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Subject</label>
                  <input
                    className={inputCls}
                    placeholder="Brief summary of your banking request"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Message / Details</label>
                  <textarea
                    className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:text-sm"
                    placeholder="Include account details, reference IDs, or dates to help our concierge resolve your case faster..."
                    rows={5}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                  />
                </div>

                <button
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm h-10 px-4 w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2.5"
                  type="submit"
                >
                  <Send className="mr-2 h-4 w-4" />
                  Submit Support Case
                </button>
              </form>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* Live Support Cases Tracker */}
          <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
            <div className="flex flex-col space-y-1.5 p-6 pb-3">
              <div className="flex items-center justify-between">
                <div className="font-semibold tracking-tight text-lg">My Support Cases</div>
                <div className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold border-transparent bg-secondary text-secondary-foreground">
                  {tickets.length}
                </div>
              </div>
              <div className="text-muted-foreground text-xs">
                Live case history and responses from Valtier Client Concierge
              </div>
              {tickets.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {(['ALL', 'Open', 'In Review', 'Resolved'] as const).map((statusTab) => (
                    <button
                      key={statusTab}
                      type="button"
                      onClick={() => setTicketFilter(statusTab)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                        ticketFilter === statusTab
                          ? 'bg-emerald-600 text-white'
                          : 'bg-muted text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {statusTab === 'ALL' ? 'All' : statusTab}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="p-6 pt-0 space-y-3">
              {filteredTickets.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  <CheckCircle className="h-8 w-8 mx-auto mb-2 text-muted-foreground/50" />
                  {tickets.length === 0
                    ? 'No support cases submitted yet.'
                    : `No ${ticketFilter.toLowerCase()} cases.`}
                </div>
              ) : (
                filteredTickets.map((t) => {
                  const isExpanded = expandedTicketId === t.id;
                  const statusTone =
                    t.status === 'Resolved'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300'
                      : t.status === 'In Review'
                        ? 'bg-blue-50 text-blue-600 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400'
                        : 'bg-amber-500/10 text-amber-600 border-amber-200 dark:text-amber-400 dark:border-amber-900/50';
                  return (
                    <div key={t.id} className="rounded-lg border p-3 space-y-2 text-xs">
                      <button
                        type="button"
                        onClick={() => setExpandedTicketId(isExpanded ? null : t.id)}
                        className="w-full text-left flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-foreground truncate">{t.subject}</div>
                          <div className="text-[11px] text-muted-foreground mt-0.5">
                            {t.id} · {t.category}
                            {t.priority === 'Urgent' && (
                              <span className="ml-1.5 text-red-600 dark:text-red-400 font-semibold">
                                · Urgent
                              </span>
                            )}
                          </div>
                        </div>
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold shrink-0 ${statusTone}`}
                        >
                          {t.status}
                        </span>
                      </button>

                      <p
                        className={`text-muted-foreground whitespace-pre-wrap ${
                          isExpanded ? '' : 'line-clamp-2'
                        }`}
                      >
                        {t.message}
                      </p>

                      {t.adminReply && (
                        <div className="rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-3 py-2 text-emerald-800 dark:text-emerald-300">
                          <span className="font-semibold block mb-1">
                            Valtier Concierge Response:
                          </span>
                          {t.adminReply}
                        </div>
                      )}

                      <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t">
                        <span>Submitted {t.createdAt}</span>
                        <button
                          type="button"
                          onClick={() => setExpandedTicketId(isExpanded ? null : t.id)}
                          className="text-emerald-600 dark:text-emerald-400 font-medium hover:underline"
                        >
                          {isExpanded ? 'Hide Details' : 'View Full Case'}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Searchable Categorized Knowledge Base */}
          <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
            <div className="flex flex-col space-y-1.5 p-6 pb-3">
              <div className="flex items-center gap-2">
                <FileQuestion className="h-5 w-5 text-emerald-600" />
                <div className="font-semibold tracking-tight text-lg">
                  Banking Knowledge Base
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-2">
                {FAQ_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setFaqCategory(cat);
                      setOpenFaqIdx(0);
                    }}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                      faqCategory === cat
                        ? 'bg-emerald-600 text-white'
                        : 'bg-muted text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
            <div className="p-6 pt-0 space-y-2">
              {filteredFaqs.length === 0 ? (
                <div className="py-6 text-center text-xs text-muted-foreground">
                  No articles matched &quot;{searchQuery}&quot;. Open a support case on the left and
                  our team will assist directly.
                </div>
              ) : (
                filteredFaqs.map((item, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div key={item.q} className="border rounded-lg overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                        className="w-full text-left px-3.5 py-2.5 text-xs font-semibold flex items-center justify-between gap-2 hover:bg-muted/40 transition-colors"
                      >
                        <span>{item.q}</span>
                        <ChevronDown
                          className={`h-4 w-4 flex-shrink-0 transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-3.5 pb-3 pt-1 text-xs text-muted-foreground border-t bg-muted/20 leading-relaxed">
                          <span className="inline-block text-[10px] font-semibold uppercase text-emerald-700 dark:text-emerald-400 mb-1">
                            {item.category}
                          </span>
                          <p>{item.a}</p>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
