import { FormEvent, useState } from 'react';
import {
  Bell,
  Check,
  CheckCheck,
  CheckCircle,
  ChevronDown,
  Clock,
  CreditCard,
  Eye,
  EyeOff,
  FileQuestion,
  Headphones,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  Phone,
  Send,
  Shield,
  ShieldCheck,
  User,
} from 'lucide-react';
import {
  BankAccount,
  formatCurrency,
  MemberProfile,
  PortalNotification,
  SupportTicket,
} from '../types/banking';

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
    <div className="w-full">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Bell className="h-6 w-6" />
            Notifications
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            {unreadCount} unread {unreadCount === 1 ? 'notification' : 'notifications'}
          </p>
        </div>
        <button
          type="button"
          disabled={unreadCount === 0}
          onClick={onMarkAllRead}
          className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2"
        >
          <CheckCheck className="mr-2 h-4 w-4" />
          Mark All as Read
        </button>
      </div>

      <div className="bg-card p-6 rounded-xl shadow-sm border border-border">
        <div className="overflow-x-auto">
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
                      <div className="rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80 flex items-center gap-1 w-fit">
                        <CheckCheck className="h-3 w-3" />
                        Read
                      </div>
                    ) : (
                      <div className="rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent bg-primary text-primary-foreground hover:bg-primary/80 flex items-center gap-1 w-fit">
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
                        className="inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3"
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

  const hasMinLen = newPwd.length >= 8;
  const hasNumber = /\d/.test(newPwd);
  const pwdsMatch = newPwd.length > 0 && newPwd === confirmPwd;
  const canUpdatePwd = Boolean(currentPwd) && hasMinLen && hasNumber && pwdsMatch && !pwdSaving;

  const initialLetter = (profile.fullName || 'D').charAt(0).toUpperCase();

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
                  <div className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300">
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
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border bg-background hover:text-accent-foreground h-9 rounded-md px-3 text-red-600 border-red-200 hover:bg-red-50 dark:hover:bg-red-950/40"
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
            className={`justify-center whitespace-nowrap rounded-sm py-1.5 font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 flex items-center gap-1 text-xs sm:text-sm px-1 sm:px-3 ${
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
            className={`justify-center whitespace-nowrap rounded-sm py-1.5 font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 flex items-center gap-1 text-xs sm:text-sm px-1 sm:px-3 ${
              activeTab === 'security' ? 'bg-background text-foreground shadow-sm' : ''
            }`}
          >
            <Shield className="h-4 w-4 flex-shrink-0" />
            <span className="hidden sm:inline">Security &amp; Password</span>
            <span className="sm:hidden">Security</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'accounts'}
            onClick={() => setActiveTab('accounts')}
            className={`justify-center whitespace-nowrap rounded-sm py-1.5 font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 flex items-center gap-1 text-xs sm:text-sm px-1 sm:px-3 ${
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
                    className="inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 rounded-md px-3"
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
                      <span className="font-semibold text-foreground">{profile.dateOfBirth}</span>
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
              <div className="lg:col-span-7">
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
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm pr-10"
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
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm pr-10"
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
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm pr-10"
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
                        className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 h-10 px-4 w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2.5"
                        type="submit"
                        disabled={!canUpdatePwd}
                      >
                        Update Password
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
                          Your credentials are protected with industry-standard bcrypt hash and SSL
                          transport encryption.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-3 rounded-lg border bg-card">
                      <CheckCircle className="h-5 w-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-semibold text-foreground">Security Email Alerts</h4>
                        <p className="text-muted-foreground mt-0.5">
                          Whenever your password or profile credentials change, automated
                          notifications are immediately dispatched to your verified email.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-3 rounded-lg border bg-card">
                      <Lock className="h-5 w-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-semibold text-foreground">Transfer PIN Protection</h4>
                        <p className="text-muted-foreground mt-0.5">
                          High-value wire transfers and withdrawals require secondary PIN
                          authorization.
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
                  All linked checking, savings, and investment accounts
                </div>
              </div>
              <div className="p-6 pt-0">
                <div className="overflow-x-auto">
                  <div className="relative w-full overflow-auto">
                    <table className="w-full caption-bottom text-sm">
                      <thead className="[&_tr]:border-b">
                        <tr className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                          <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0">
                            Account ID
                          </th>
                          <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0">
                            Type
                          </th>
                          <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0">
                            Account Number
                          </th>
                          <th className="h-12 px-4 align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0 text-right">
                            Current Balance
                          </th>
                        </tr>
                      </thead>
                      <tbody className="[&_tr:last-child]:border-0">
                        {accounts.map((acc) => (
                          <tr
                            key={acc.id}
                            className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted"
                          >
                            <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 font-medium">
                              #{acc.id}
                            </td>
                            <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0">
                              {acc.type}
                            </td>
                            <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 font-mono">
                              •••• {acc.accountNumber.slice(-4)}
                            </td>
                            <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 text-right font-semibold text-emerald-700 dark:text-emerald-400">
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
  tickets: SupportTicket[];
  onSubmitTicket: (payload: {
    name: string;
    email: string;
    phone: string;
    category: string;
    priority: 'Normal' | 'Urgent';
    subject: string;
    message: string;
  }) => void;
}

const FAQS = [
  {
    q: 'How long does an international wire transfer take?',
    a: 'International SWIFT wire transfers typically clear within 1 to 3 business days depending on intermediary correspondent banks and currency corridors.',
  },
  {
    q: 'How can I update my account password or security settings?',
    a: 'Navigate to Profile in the sidebar, select the Security & Password tab, and enter your current password along with your new credentials.',
  },
  {
    q: 'What should I do if my debit card is lost or stolen?',
    a: 'Open the Cards page to freeze your card immediately, then submit an Urgent inquiry below or call our 24/7 phone banking team.',
  },
  {
    q: 'Why is my transfer or deposit pending?',
    a: 'High-value transfers and wire transfers remain pending until secondary Transfer PIN verification is completed on the Pending page.',
  },
  {
    q: 'How do I complete KYC (Identity) verification?',
    a: 'Visit the KYC Verification section from the sidebar to upload the front and back of your government-issued ID and confirm your residential address.',
  },
];

export function SupportView({ profile, tickets, onSubmitTicket }: SupportViewProps) {
  const [name, setName] = useState(profile.fullName);
  const [email, setEmail] = useState(profile.email);
  const [phone, setPhone] = useState(profile.phone);
  const [category, setCategory] = useState('General Inquiry');
  const [priority, setPriority] = useState<'Normal' | 'Urgent'>('Normal');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    onSubmitTicket({
      name: name.trim() || profile.fullName,
      email: email.trim() || profile.email,
      phone: phone.trim(),
      category,
      priority,
      subject: subject.trim(),
      message: message.trim(),
    });
    setSubject('');
    setMessage('');
  };

  const inputCls =
    'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm';
  const selectCls =
    'flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';

  return (
    <div className="space-y-8 pb-12 max-w-6xl mx-auto">
      <div className="rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-700 to-cyan-800 p-8 text-white shadow-xl">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm text-xs font-semibold uppercase tracking-wider mb-3">
            <Headphones className="h-3.5 w-3.5" />
            24/7 Dedicated Support
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Help &amp; Support Center
          </h1>
          <p className="mt-2 text-emerald-100 text-sm sm:text-base leading-relaxed">
            Have questions about your accounts, wire transfers, cards, or security? Submit an
            inquiry below or reach our concierge team directly.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-lg border bg-card text-card-foreground shadow-sm hover:shadow-md transition-shadow border-emerald-100 dark:border-emerald-950">
          <div className="p-6 pt-6 flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center flex-shrink-0 text-emerald-600 dark:text-emerald-400">
              <Phone className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">Phone Banking</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Available 24/7 worldwide</p>
              <div className="mt-2 text-sm font-medium text-emerald-700 dark:text-emerald-400 space-y-0.5">
                <div>+1 (656) 587-7247</div>
                <div>+44 7882 752978</div>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-lg border bg-card text-card-foreground shadow-sm hover:shadow-md transition-shadow border-teal-100 dark:border-teal-950">
          <div className="p-6 pt-6 flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-teal-100 dark:bg-teal-950 flex items-center justify-center flex-shrink-0 text-teal-600 dark:text-teal-400">
              <Mail className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">Direct Email</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Response within 24 hours</p>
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

        <div className="rounded-lg border bg-card text-card-foreground shadow-sm hover:shadow-md transition-shadow border-cyan-100 dark:border-cyan-950">
          <div className="p-6 pt-6 flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-cyan-100 dark:bg-cyan-950 flex items-center justify-center flex-shrink-0 text-cyan-600 dark:text-cyan-400">
              <Clock className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">Ticket Response Time</h3>
              <p className="text-xs text-muted-foreground mt-0.5">In-app notifications</p>
              <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                Tickets submitted below trigger automated admin alerts. Urgent matters are
                prioritized within 2 hours.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7">
          <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
            <div className="flex flex-col space-y-1.5 p-6">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-emerald-600" />
                <div className="text-2xl font-semibold leading-none tracking-tight">
                  Submit an Inquiry or Request
                </div>
              </div>
              <div className="text-sm text-muted-foreground">
                Fill out the form below. Our support administrators will review your inquiry and
                update you directly in your dashboard and via email.
              </div>
            </div>
            <div className="p-6 pt-0">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Your Name</label>
                    <input
                      className={inputCls}
                      placeholder="e.g. John Doe"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Email Address</label>
                    <input
                      className={inputCls}
                      placeholder="e.g. john@example.com"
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
                    <div className="relative">
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className={selectCls}
                      >
                        <option value="General Inquiry">General Inquiry</option>
                        <option value="Account & Balance">Account &amp; Balance</option>
                        <option value="Transfers & Wire">Transfers &amp; Wire</option>
                        <option value="Debit / Virtual Cards">Debit / Virtual Cards</option>
                        <option value="KYC & Verification">KYC &amp; Verification</option>
                        <option value="Security & Access">Security &amp; Access</option>
                        <option value="Deposit Inquiry">Deposit Inquiry</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Priority</label>
                    <div className="relative">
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
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Subject</label>
                  <input
                    className={inputCls}
                    placeholder="Brief description of your issue or request"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Message / Details</label>
                  <textarea
                    className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
                    placeholder="Please describe your question or issue in detail. Include any relevant account numbers or reference IDs..."
                    rows={5}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                  />
                </div>

                <button
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 h-10 px-4 w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2.5"
                  type="submit"
                >
                  <Send className="mr-2 h-4 w-4" />
                  Submit Inquiry
                </button>
              </form>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
            <div className="flex flex-col space-y-1.5 p-6 pb-3">
              <div className="flex items-center justify-between">
                <div className="font-semibold tracking-tight text-lg">My Submitted Inquiries</div>
                <div className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80">
                  {tickets.length}
                </div>
              </div>
              <div className="text-muted-foreground text-xs">
                Track status and replies from administration
              </div>
            </div>
            <div className="p-6 pt-0 space-y-3">
              {tickets.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  <CheckCircle className="h-8 w-8 mx-auto mb-2 text-muted-foreground/50" />
                  No inquiries submitted yet.
                </div>
              ) : (
                tickets.map((t) => (
                  <div key={t.id} className="rounded-lg border p-3 space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-foreground truncate">{t.subject}</span>
                      <span className="inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300">
                        {t.status}
                      </span>
                    </div>
                    <p className="text-muted-foreground line-clamp-2">{t.message}</p>
                    {t.adminReply && (
                      <div className="mt-1.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1.5 text-emerald-800 dark:text-emerald-300">
                        <span className="font-semibold">Admin Reply: </span>
                        {t.adminReply}
                      </div>
                    )}
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1">
                      <span>
                        {t.id} · {t.category}
                      </span>
                      <span>{t.createdAt}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-lg border bg-card text-card-foreground shadow-sm">
            <div className="flex flex-col space-y-1.5 p-6 pb-3">
              <div className="flex items-center gap-2">
                <FileQuestion className="h-5 w-5 text-emerald-600" />
                <div className="font-semibold tracking-tight text-lg">
                  Frequently Asked Questions
                </div>
              </div>
            </div>
            <div className="p-6 pt-0 space-y-2">
              {FAQS.map((item, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div key={item.q} className="border rounded-lg overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      className="w-full text-left px-3.5 py-2.5 text-xs font-semibold flex items-center justify-between hover:bg-muted/40 transition-colors"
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
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
