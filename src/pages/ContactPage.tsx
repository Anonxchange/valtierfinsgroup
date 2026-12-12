import { useEffect, useState } from 'react';
import { MemberProfile } from '../types/banking';
import { PageNavigateProps } from '../types/routes';

interface ContactPageProps extends PageNavigateProps {
  isAuthenticated?: boolean;
  memberProfile?: MemberProfile;
  onSubmitInquiry?: (payload: {
    name: string;
    email: string;
    phone: string;
    category: string;
    priority: 'Normal' | 'Urgent';
    subject: string;
    message: string;
  }) => string;
}

export function ContactPage({
  isAuthenticated = false,
  memberProfile,
  onSubmitInquiry,
  onNavigate,
}: ContactPageProps) {
  const [fullName, setFullName] = useState(memberProfile?.fullName ?? '');
  const [email, setEmail] = useState(memberProfile?.email ?? '');
  const [phone, setPhone] = useState(memberProfile?.phone ?? '');
  const [category, setCategory] = useState('General Inquiry');
  const [priority, setPriority] = useState<'Normal' | 'Urgent'>('Normal');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [feedback, setFeedback] = useState<{
    type: 'error' | 'success';
    text: string;
    ticketId?: string;
  } | null>(null);

  useEffect(() => {
    if (memberProfile) {
      setFullName((prev) => prev || memberProfile.fullName);
      setEmail((prev) => prev || memberProfile.email);
      setPhone((prev) => prev || memberProfile.phone);
    }
  }, [memberProfile]);

  const handleSubmit = () => {
    if (!fullName.trim() || !email.trim() || !subject.trim() || !message.trim()) {
      setFeedback({
        type: 'error',
        text: 'Please complete all required fields (*) before sending your message.',
      });
      return;
    }

    const ticketId =
      onSubmitInquiry?.({
        name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        category,
        priority,
        subject: subject.trim(),
        message: message.trim(),
      }) ?? `REF-${Date.now().toString().slice(-5)}`;

    setFeedback({
      type: 'success',
      ticketId,
      text: isAuthenticated
        ? `Case ${ticketId} created and synced to your Member Help Center. Our Client Concierge team will respond directly in your portal.`
        : `Thank you, ${fullName.trim()}. Your ${category.toLowerCase()} inquiry (${ticketId}) has been logged with Valtier Client Concierge.`,
    });
    setSubject('');
    setMessage('');
  };

  return (
    <>
      <section className="relative py-20 lg:py-32 bg-gradient-to-br from-emerald-600 via-teal-700 to-blue-800 dark:from-green-800 dark:via-green-900 dark:to-gray-900 overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.1),transparent_50%)]" />
          <div className="absolute bottom-0 right-0 w-full h-full bg-[radial-gradient(circle_at_70%_80%,rgba(255,255,255,0.05),transparent_50%)]" />
        </div>
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center px-4 py-2 bg-white/10 backdrop-blur-sm text-white/90 rounded-full text-sm font-semibold mb-6 border border-white/20">
            <i className="fa-solid fa-envelope mr-2" />
            Get in Touch
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-6">
            We&apos;re Here to Help
          </h1>
          <p className="text-xl text-emerald-100 max-w-3xl mx-auto leading-relaxed">
            Have a question about our private banking services or need personal assistance? Contact
            our team anytime.
          </p>
          {isAuthenticated && (
            <div className="mt-8">
              <a
                href="/support"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('support');
                }}
                className="inline-flex items-center justify-center px-6 py-3 bg-white text-emerald-700 font-semibold rounded-2xl shadow-lg hover:bg-gray-100 transition-colors"
              >
                <i className="fa-solid fa-headset mr-2" />
                Open Member Help Center &amp; Live Cases
              </a>
            </div>
          )}
        </div>
      </section>

      <section className="py-16 lg:py-20 bg-white dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-start">
            <div>
              <h2 className="text-3xl sm:text-4xl font-bold mb-4 text-gray-900 dark:text-white">
                Contact Information
              </h2>
              <p className="text-lg text-gray-600 dark:text-gray-300 mb-8 leading-relaxed">
                Reach out through any of our channels below. Our concierge team is available around
                the clock to support your financial operations.
              </p>
              <div className="space-y-4">
                <div className="flex items-start space-x-4 p-5 rounded-2xl bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800/50 dark:to-gray-700/50 hover:shadow-lg transition-all duration-300">
                  <div className="flex-shrink-0 w-12 h-12 bg-gradient-to-br from-green-100 to-green-200 dark:from-green-900/50 dark:to-green-800/50 rounded-xl flex items-center justify-center">
                    <i className="fa-solid fa-clock text-green-600 dark:text-green-400 text-xl" />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 dark:text-white mb-2">Banking Hours</h3>
                    <p className="text-gray-600 dark:text-gray-300 text-sm mb-1">
                      Monday – Friday: 9:00 AM – 5:00 PM EST
                    </p>
                    <p className="text-gray-600 dark:text-gray-300 text-sm mb-1">
                      Saturday: 9:00 AM – 1:00 PM EST
                    </p>
                    <p className="text-gray-600 dark:text-gray-300 text-sm mb-1">
                      Sunday: Closed (Digital Banking Active 24/7)
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-4 p-5 rounded-2xl bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800/50 dark:to-gray-700/50 hover:shadow-lg transition-all duration-300">
                  <div className="flex-shrink-0 w-12 h-12 bg-gradient-to-br from-green-100 to-green-200 dark:from-green-900/50 dark:to-green-800/50 rounded-xl flex items-center justify-center">
                    <i className="fa-solid fa-phone text-green-600 dark:text-green-400 text-xl" />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 dark:text-white mb-2">
                      24/7 Phone &amp; Fraud Desk
                    </h3>
                    <p className="text-gray-600 dark:text-gray-300 text-sm mb-1">
                      North America:{' '}
                      <a href="tel:+16565877247" className="text-green-600 dark:text-green-400">
                        +1 (656) 587-7247
                      </a>
                    </p>
                    <p className="text-gray-600 dark:text-gray-300 text-sm mb-1">
                      Europe / UK:{' '}
                      <a href="tel:+447882752978" className="text-green-600 dark:text-green-400">
                        +44 7882 752978
                      </a>
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-4 p-5 rounded-2xl bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800/50 dark:to-gray-700/50 hover:shadow-lg transition-all duration-300">
                  <div className="flex-shrink-0 w-12 h-12 bg-gradient-to-br from-green-100 to-green-200 dark:from-green-900/50 dark:to-green-800/50 rounded-xl flex items-center justify-center">
                    <i className="fa-solid fa-envelope text-green-600 dark:text-green-400 text-xl" />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 dark:text-white mb-2">Email Inquiries</h3>
                    <p className="text-gray-600 dark:text-gray-300 text-sm mb-1">
                      General:{' '}
                      <a
                        href="mailto:info@valtierfingroup.com"
                        className="text-green-600 dark:text-green-400"
                      >
                        info@valtierfingroup.com
                      </a>
                    </p>
                    <p className="text-gray-600 dark:text-gray-300 text-sm mb-1">
                      Support:{' '}
                      <a
                        href="mailto:customerservice@valtierfingroup.com"
                        className="text-green-600 dark:text-green-400"
                      >
                        customerservice@valtierfingroup.com
                      </a>
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-4 p-5 rounded-2xl bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800/50 dark:to-gray-700/50 hover:shadow-lg transition-all duration-300">
                  <div className="flex-shrink-0 w-12 h-12 bg-gradient-to-br from-green-100 to-green-200 dark:from-green-900/50 dark:to-green-800/50 rounded-xl flex items-center justify-center">
                    <i className="fa-solid fa-university text-green-600 dark:text-green-400 text-xl" />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 dark:text-white mb-2">
                      Wire &amp; Routing Quick Reference
                    </h3>
                    <p className="text-gray-600 dark:text-gray-300 text-sm mb-1">
                      ABA Routing Number: <span className="font-mono font-semibold">251480576</span>
                    </p>
                    <p className="text-gray-600 dark:text-gray-300 text-sm">
                      SWIFT / BIC Code: <span className="font-mono font-semibold">VLTGUS33</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-3xl p-8 shadow-2xl border border-gray-200/50 dark:border-gray-700/50">
              <div className="inline-flex items-center px-3 py-1 bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-full text-xs font-semibold mb-4">
                {isAuthenticated ? 'Synced to Member Support' : 'Direct Inquiry'}
              </div>
              <h2 className="text-2xl font-bold mb-2 text-gray-900 dark:text-white">
                Send Us a Message
              </h2>
              <p className="text-gray-600 dark:text-gray-300 mb-6">
                {isAuthenticated
                  ? 'You are signed in — submitting this form creates a tracked case directly in your Valtier Help Center.'
                  : 'Submit your request below. A senior representative will review and respond directly.'}
              </p>

              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold mb-2 text-gray-700 dark:text-gray-300">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2 text-gray-700 dark:text-gray-300">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2 text-gray-700 dark:text-gray-300">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-semibold mb-2 text-gray-700 dark:text-gray-300">
                      Category
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                    >
                      <option>General Inquiry</option>
                      <option>Account Opening</option>
                      <option>Wire &amp; Transfers</option>
                      <option>Debit / Credit Cards</option>
                      <option>Corporate Banking</option>
                      <option>Loans &amp; Grants</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-2 text-gray-700 dark:text-gray-300">
                      Priority
                    </label>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as 'Normal' | 'Urgent')}
                      className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                    >
                      <option value="Normal">Normal</option>
                      <option value="Urgent">Urgent</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2 text-gray-700 dark:text-gray-300">
                    Subject *
                  </label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2 text-gray-700 dark:text-gray-300">
                    Your Message *
                  </label>
                  <textarea
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                  />
                </div>

                {feedback && (
                  <div
                    role="status"
                    className={`rounded-xl px-4 py-3 text-sm font-medium ${
                      feedback.type === 'success'
                        ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-700'
                        : 'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-700'
                    }`}
                  >
                    <p>{feedback.text}</p>
                    {feedback.type === 'success' && isAuthenticated && (
                      <button
                        type="button"
                        onClick={() => onNavigate('support')}
                        className="mt-2 inline-flex items-center text-xs font-semibold hover:underline"
                      >
                        View Case in Member Help Center →
                      </button>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleSubmit}
                  className="w-full px-6 py-4 bg-gradient-to-r from-green-600 to-green-700 text-white font-semibold rounded-2xl shadow-lg"
                >
                  <i className="fa-solid fa-paper-plane mr-2" />
                  Send Message
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
