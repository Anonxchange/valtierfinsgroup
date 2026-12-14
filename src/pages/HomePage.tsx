import { PageNavigateProps } from '../types/routes';

interface HomePageProps extends PageNavigateProps {
  isAuthenticated?: boolean;
}

export function HomePage({
  isAuthenticated = false,
  onNavigate,
}: HomePageProps) {
  return (
    <>
      <section className="relative h-screen min-h-[500px] lg:min-h-[600px] flex items-center justify-center overflow-hidden bg-primary-900">
        <div className="absolute inset-0">
          <img
            alt="Modern banking experience"
            className="object-cover object-[75%_25%] md:object-center"
            data-nimg="fill"
            decoding="async"
            src="/images/valtier/valtier-6db98411.jpg"
            style={{ position: 'absolute', height: '100%', width: '100%', inset: '0px', color: 'transparent' }}
          />
          <div className="absolute inset-0 bg-gradient-to-br from-primary-900 via-primary-800 to-primary-900 lg:hidden" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/60 to-black/30 lg:from-black/70 lg:via-black/50 lg:to-transparent" />
        </div>
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div className="flex items-center min-h-[400px] lg:min-h-[500px]">
            <div className="text-white w-full lg:w-1/2 text-center lg:text-left">
              <div className="lg:hidden flex justify-center mb-6">
                <div className="w-16 h-16 bg-white/10 backdrop-blur-sm rounded-2xl flex items-center justify-center border border-white/20">
                  <i className="fa-solid fa-university text-2xl text-white" />
                </div>
              </div>
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold leading-tight mb-4 lg:mb-6">
                Valtier Financial Group
              </h1>
              <p className="lg:hidden text-primary-100 text-lg font-medium mb-6">
                Your Digital Banking Partner
              </p>
              <p className="lg:hidden">
                We do banking differently. We believe that people come first, and that everyone
                deserves a great experience every step of the way.
              </p>
              <br />
              <p className="hidden lg:block text-xl text-gray-200 mb-8 max-w-2xl leading-relaxed">
                We do banking differently. We believe that people come first, and that everyone
                deserves a great experience every step of the way.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 lg:gap-4 mb-8 lg:mb-12">
                {isAuthenticated ? (
                  <>
                    <a
                      className="inline-flex items-center justify-center px-6 lg:px-8 py-3 lg:py-4 bg-primary-600 hover:bg-primary-700 text-white font-semibold rounded-xl lg:rounded-2xl transition-all duration-300 shadow-2xl shadow-primary-600/30 hover:shadow-primary-600/50 hover:-translate-y-1 hover:scale-105"
                      href="/dashboard"
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate('dashboard');
                      }}
                    >
                      <i className="fa-solid fa-university mr-2 lg:mr-3" />
                      Go to My Dashboard
                    </a>
                    <a
                      className="inline-flex items-center justify-center px-6 lg:px-8 py-3 lg:py-4 bg-white/10 backdrop-blur-sm hover:bg-white/20 text-white font-semibold rounded-xl lg:rounded-2xl transition-all duration-300 border border-white/30 hover:border-white/50 hover:-translate-y-1"
                      href="/support"
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate('support');
                      }}
                    >
                      <i className="fa-solid fa-headset mr-2 lg:mr-3" />
                      Help Center
                    </a>
                  </>
                ) : (
                  <>
                    <a
                      className="inline-flex items-center justify-center px-6 lg:px-8 py-3 lg:py-4 bg-primary-600 hover:bg-primary-700 text-white font-semibold rounded-xl lg:rounded-2xl transition-all duration-300 shadow-2xl shadow-primary-600/30 hover:shadow-primary-600/50 hover:-translate-y-1 hover:scale-105"
                      href="/signup"
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate('signup');
                      }}
                    >
                      <i className="fa-solid fa-user-plus mr-2 lg:mr-3" />
                      Open Account Today
                    </a>
                    <a
                      className="inline-flex items-center justify-center px-6 lg:px-8 py-3 lg:py-4 bg-white/10 backdrop-blur-sm hover:bg-white/20 text-white font-semibold rounded-xl lg:rounded-2xl transition-all duration-300 border border-white/30 hover:border-white/50 hover:-translate-y-1"
                      href="/login"
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate('login');
                      }}
                    >
                      <i className="fa-solid fa-sign-in-alt mr-2 lg:mr-3" />
                      Login to Banking
                    </a>
                  </>
                )}
              </div>
              <div className="lg:hidden grid grid-cols-2 gap-4 pt-6 border-t border-white/20">
                <div className="text-center">
                  <p className="text-xl font-bold text-white">50K+</p>
                  <p className="text-xs text-primary-100">Happy Customers</p>
                </div>
                <div className="text-center">
                  <p className="text-xl font-bold text-white">$2.5B+</p>
                  <p className="text-xs text-primary-100">Assets Managed</p>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="hidden lg:block absolute bottom-0 left-0 right-0 z-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-3 gap-4 pb-8">
              <div className="bg-primary-600 hover:bg-primary-700 transition-all duration-300 rounded-2xl p-6 text-white shadow-2xl hover:shadow-primary-600/30 hover:-translate-y-2 group">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-primary-100 text-sm font-medium mb-1">ROUTING #</p>
                    <p className="text-2xl font-bold">251480576</p>
                  </div>
                  <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                    <i className="fa-solid fa-university text-xl" />
                  </div>
                </div>
              </div>
              <div className="bg-teal-500 hover:bg-teal-600 transition-all duration-300 rounded-2xl p-6 text-white shadow-2xl hover:shadow-teal-500/30 hover:-translate-y-2 group">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-teal-100 text-sm font-medium mb-1">BRANCH HOURS</p>
                    <p className="text-lg font-bold">Mon-Fri: 9AM-5PM</p>
                    <p className="text-sm text-teal-100">Sat: 9AM-1PM</p>
                  </div>
                  <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                    <i className="fa-solid fa-clock text-xl" />
                  </div>
                </div>
              </div>
              <a
                href={isAuthenticated ? '/support' : '/contact'}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(isAuthenticated ? 'support' : 'contact');
                }}
                className="bg-purple-600 hover:bg-purple-700 transition-all duration-300 rounded-2xl p-6 text-white shadow-2xl hover:shadow-purple-600/30 hover:-translate-y-2 group block"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-purple-100 text-sm font-medium mb-1">24/7 SUPPORT</p>
                    <p className="text-lg font-bold">+1 (656) 587-7247</p>
                    <p className="text-lg font-bold">+44 7882 752978</p>
                    <p className="text-sm text-purple-100">Always here to help</p>
                  </div>
                  <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                    <i className="fa-solid fa-phone text-xl" />
                  </div>
                </div>
              </a>
            </div>
          </div>
        </div>
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-30">
          <div className="w-6 h-10 border-2 border-white/50 rounded-full flex justify-center">
            <div className="w-1 h-3 bg-white/70 rounded-full mt-2 animate-bounce" />
          </div>
        </div>
      </section>

      <section className="relative py-16 lg:py-20 bg-gradient-to-br from-slate-50 via-white to-primary-50 dark:from-gray-900 dark:via-gray-800 dark:to-primary-900/20 overflow-hidden">
        <div className="absolute inset-0 opacity-30">
          <div className="absolute top-20 left-10 w-72 h-72 bg-primary-200 dark:bg-primary-800 rounded-full blur-3xl animate-pulse" />
          <div
            className="absolute bottom-20 right-10 w-96 h-96 bg-teal-200 dark:bg-teal-800 rounded-full blur-3xl animate-pulse"
            style={{ animationDelay: '1000ms' }}
          />
        </div>
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12 lg:mb-16">
            <div className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-primary-100 to-primary-200 dark:from-primary-900/50 dark:to-primary-800/50 text-primary-700 dark:text-primary-300 rounded-full text-sm font-semibold mb-4 shadow-lg backdrop-blur-sm border border-primary-200/50 dark:border-primary-700/50">
              <i className="fa-solid fa-chart-line mr-2 animate-pulse" />
              Valtier Financial Group Rates
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold bg-gradient-to-r from-gray-900 via-primary-800 to-gray-900 dark:from-white dark:via-primary-300 dark:to-white bg-clip-text text-transparent mb-4">
              Valtier Financial Group Member Care
            </h2>
            <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              Discover competitive rates designed to help your money grow faster
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            <div className="group relative bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all duration-500 hover:-translate-y-3 border border-gray-200/50 dark:border-gray-700/50 hover:border-primary-300/50 dark:hover:border-primary-600/50 overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-primary-500/10 via-transparent to-blue-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              <div className="relative z-10">
                <div className="flex items-center justify-center w-16 h-16 bg-gradient-to-br from-primary-100 to-primary-200 dark:from-primary-900/50 dark:to-primary-800/50 rounded-2xl mb-6 group-hover:scale-110 group-hover:rotate-6 transition-all duration-300 shadow-lg">
                  <i className="fa-solid fa-piggy-bank text-xl text-primary-600 dark:text-primary-400" />
                </div>
                <div className="text-center">
                  <div className="text-3xl lg:text-4xl font-bold bg-gradient-to-r from-primary-600 to-blue-600 dark:from-primary-400 dark:to-blue-400 bg-clip-text text-transparent mb-2">
                    3.75%
                  </div>
                  <div className="text-sm text-gray-500 dark:text-gray-400 mb-3 font-medium">APY*</div>
                  <div className="font-bold text-gray-900 dark:text-white mb-2 text-sm">
                    HIGH YIELD SAVINGS
                  </div>
                  <div className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                    High Yield Savings Rate
                  </div>
                </div>
                <div className="mt-4 text-center">
                  <span className="inline-flex items-center px-3 py-1.5 bg-gradient-to-r from-blue-100 to-blue-200 dark:from-blue-900/30 dark:to-blue-800/30 text-blue-700 dark:text-blue-400 rounded-full text-xs font-bold shadow-sm">
                    <i className="fa-solid fa-star mr-1 animate-pulse" />
                    FEATURED
                  </span>
                </div>
              </div>
            </div>

            <div className="group relative bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all duration-500 hover:-translate-y-3 border border-gray-200/50 dark:border-gray-700/50 hover:border-teal-300/50 dark:hover:border-teal-600/50 overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-teal-500/10 via-transparent to-green-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              <div className="relative z-10">
                <div className="flex items-center justify-center w-16 h-16 bg-gradient-to-br from-teal-100 to-teal-200 dark:from-teal-900/50 dark:to-teal-800/50 rounded-2xl mb-6 group-hover:scale-110 group-hover:rotate-6 transition-all duration-300 shadow-lg">
                  <i className="fa-solid fa-certificate text-xl text-teal-600 dark:text-teal-400" />
                </div>
                <div className="text-center">
                  <div className="text-3xl lg:text-4xl font-bold bg-gradient-to-r from-teal-600 to-green-600 dark:from-teal-400 dark:to-green-400 bg-clip-text text-transparent mb-2">
                    3.65%
                  </div>
                  <div className="text-sm text-gray-500 dark:text-gray-400 mb-3 font-medium">APY*</div>
                  <div className="font-bold text-gray-900 dark:text-white mb-2 text-sm">
                    18 MONTH CERTIFICATE
                  </div>
                  <div className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                    Valtier Financial Group Certificate Rates
                  </div>
                </div>
                <div className="mt-4 text-center">
                  <span className="inline-flex items-center px-3 py-1.5 bg-gradient-to-r from-teal-100 to-teal-200 dark:from-teal-900/30 dark:to-teal-800/30 text-teal-700 dark:text-teal-400 rounded-full text-xs font-bold shadow-sm">
                    <i className="fa-solid fa-coins mr-1" />
                    SAVINGS
                  </span>
                </div>
              </div>
            </div>

            <div className="group relative bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all duration-500 hover:-translate-y-3 border border-gray-200/50 dark:border-gray-700/50 hover:border-purple-300/50 dark:hover:border-purple-600/50 overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 via-transparent to-pink-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              <div className="relative z-10">
                <div className="flex items-center justify-center w-16 h-16 bg-gradient-to-br from-purple-100 to-purple-200 dark:from-purple-900/50 dark:to-purple-800/50 rounded-2xl mb-6 group-hover:scale-110 group-hover:rotate-6 transition-all duration-300 shadow-lg">
                  <i className="fa-solid fa-credit-card text-xl text-purple-600 dark:text-purple-400" />
                </div>
                <div className="text-center">
                  <div className="text-3xl lg:text-4xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 dark:from-purple-400 dark:to-pink-400 bg-clip-text text-transparent mb-2">
                    4.00%
                  </div>
                  <div className="text-sm text-gray-500 dark:text-gray-400 mb-3 font-medium">APR*</div>
                  <div className="font-bold text-gray-900 dark:text-white mb-2 text-sm">
                    CREDIT CARDS
                  </div>
                  <div className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                    Valtier Financial Group Credit Card Rates
                  </div>
                </div>
                <div className="mt-4 text-center">
                  <span className="inline-flex items-center px-3 py-1.5 bg-gradient-to-r from-purple-100 to-purple-200 dark:from-purple-900/30 dark:to-purple-800/30 text-purple-700 dark:text-purple-400 rounded-full text-xs font-bold shadow-sm">
                    <i className="fa-solid fa-credit-card mr-1" />
                    CREDIT
                  </span>
                </div>
              </div>
            </div>

            <div className="group relative bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all duration-500 hover:-translate-y-3 border border-gray-200/50 dark:border-gray-700/50 hover:border-orange-300/50 dark:hover:border-orange-600/50 overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-orange-500/10 via-transparent to-red-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              <div className="relative z-10">
                <div className="flex items-center justify-center w-16 h-16 bg-gradient-to-br from-orange-100 to-orange-200 dark:from-orange-900/50 dark:to-orange-800/50 rounded-2xl mb-6 group-hover:scale-110 group-hover:rotate-6 transition-all duration-300 shadow-lg">
                  <i className="fa-solid fa-hand-holding-dollar text-xl text-orange-600 dark:text-orange-400" />
                </div>
                <div className="text-center">
                  <div className="text-3xl lg:text-4xl font-bold bg-gradient-to-r from-orange-600 to-red-600 dark:from-orange-400 dark:to-red-400 bg-clip-text text-transparent mb-2">
                    15.49%
                  </div>
                  <div className="text-sm text-gray-500 dark:text-gray-400 mb-3 font-medium">APR*</div>
                  <div className="font-bold text-gray-900 dark:text-white mb-2 text-sm">LOANS</div>
                  <div className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                    Valtier Financial Group Standard Loan Rates
                  </div>
                </div>
                <div className="mt-4 text-center">
                  <span className="inline-flex items-center px-3 py-1.5 bg-gradient-to-r from-orange-100 to-orange-200 dark:from-orange-900/30 dark:to-orange-800/30 text-orange-700 dark:text-orange-400 rounded-full text-xs font-bold shadow-sm">
                    <i className="fa-solid fa-percentage mr-1" />
                    MORTGAGE
                  </span>
                </div>
              </div>
            </div>
          </div>
          <div className="text-center mt-8 lg:mt-12">
            <div className="inline-flex items-center px-4 py-2 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-full shadow-lg border border-gray-200/50 dark:border-gray-700/50">
              <i className="fa-solid fa-info-circle text-primary-600 dark:text-primary-400 mr-2" />
              <p className="text-sm text-gray-600 dark:text-gray-300 font-medium">
                *Annual Percentage Yield. Rates subject to change. Terms and conditions apply.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="relative py-16 lg:py-20 bg-gradient-to-br from-primary-600 via-primary-700 to-primary-800 dark:from-primary-800 dark:via-primary-900 dark:to-gray-900 overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.1),transparent_50%)]" />
          <div className="absolute bottom-0 right-0 w-full h-full bg-[radial-gradient(circle_at_70%_80%,rgba(255,255,255,0.05),transparent_50%)]" />
          <div className="absolute top-20 left-20 w-32 h-32 bg-white/10 rounded-full blur-xl animate-float" />
          <div className="absolute bottom-20 right-20 w-48 h-48 bg-white/5 rounded-full blur-2xl animate-float-delayed" />
        </div>
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12 lg:mb-16">
            <div className="inline-flex items-center px-4 py-2 bg-white/10 backdrop-blur-sm text-white/90 rounded-full text-sm font-semibold mb-4 border border-white/20">
              <i className="fa-solid fa-concierge-bell mr-2 animate-pulse" />
              Our Services
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-4">
              How Can We Help You Today?
            </h2>
            <p className="text-xl text-primary-100 max-w-2xl mx-auto">
              Comprehensive banking solutions tailored to your needs
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            <a
              href="/chart"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('personal');
              }}
              className="group relative bg-white/5 backdrop-blur-sm rounded-2xl p-6 text-center transition-all duration-500 hover:bg-white/10 hover:-translate-y-2 border border-white/10 hover:border-white/20 hover:shadow-2xl hover:shadow-white/10 block"
            >
              <div className="flex items-center justify-center w-20 h-20 bg-gradient-to-br from-white/20 to-white/10 rounded-2xl mb-6 mx-auto group-hover:scale-110 group-hover:rotate-6 transition-all duration-300 shadow-lg backdrop-blur-sm border border-white/20 group-hover:border-white/30">
                <i className="fa-solid fa-university text-2xl text-white group-hover:text-primary-100" />
              </div>
              <h3 className="text-xl font-bold text-white mb-3 group-hover:text-primary-100 transition-colors">
                Deposit Accounts
              </h3>
              <p className="text-primary-100 leading-relaxed group-hover:text-white/90 transition-colors">
                Secure your money with our high-yield savings and checking accounts designed for
                growth.
              </p>
            </a>

            <a
              href="/cards"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('cards');
              }}
              className="group relative bg-white/5 backdrop-blur-sm rounded-2xl p-6 text-center transition-all duration-500 hover:bg-white/10 hover:-translate-y-2 border border-white/10 hover:border-white/20 hover:shadow-2xl hover:shadow-white/10 block"
            >
              <div className="flex items-center justify-center w-20 h-20 bg-gradient-to-br from-white/20 to-white/10 rounded-2xl mb-6 mx-auto group-hover:scale-110 group-hover:rotate-6 transition-all duration-300 shadow-lg backdrop-blur-sm border border-white/20 group-hover:border-white/30">
                <i className="fa-solid fa-credit-card text-2xl text-white group-hover:text-primary-100" />
              </div>
              <h3 className="text-xl font-bold text-white mb-3 group-hover:text-primary-100 transition-colors">
                Credit &amp; Virtual Cards
              </h3>
              <p className="text-primary-100 leading-relaxed group-hover:text-white/90 transition-colors">
                Find the perfect card for your lifestyle and spending habits with competitive rates.
              </p>
            </a>

            <a
              href="/send-money"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('loans');
              }}
              className="group relative bg-white/5 backdrop-blur-sm rounded-2xl p-6 text-center transition-all duration-500 hover:bg-white/10 hover:-translate-y-2 border border-white/10 hover:border-white/20 hover:shadow-2xl hover:shadow-white/10 block"
            >
              <div className="flex items-center justify-center w-20 h-20 bg-gradient-to-br from-white/20 to-white/10 rounded-2xl mb-6 mx-auto group-hover:scale-110 group-hover:rotate-6 transition-all duration-300 shadow-lg backdrop-blur-sm border border-white/20 group-hover:border-white/30">
                <i className="fa-solid fa-home text-2xl text-white group-hover:text-primary-100" />
              </div>
              <h3 className="text-xl font-bold text-white mb-3 group-hover:text-primary-100 transition-colors">
                Loans
              </h3>
              <p className="text-primary-100 leading-relaxed group-hover:text-white/90 transition-colors">
                Get competitive rates on personal, auto, and home loans tailored to your financial
                goals.
              </p>
            </a>

            <a
              href="/alerts"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('alerts');
              }}
              className="group relative bg-white/5 backdrop-blur-sm rounded-2xl p-6 text-center transition-all duration-500 hover:bg-white/10 hover:-translate-y-2 border border-white/10 hover:border-white/20 hover:shadow-2xl hover:shadow-white/10 block"
            >
              <div className="flex items-center justify-center w-20 h-20 bg-gradient-to-br from-white/20 to-white/10 rounded-2xl mb-6 mx-auto group-hover:scale-110 group-hover:rotate-6 transition-all duration-300 shadow-lg backdrop-blur-sm border border-white/20 group-hover:border-white/30">
                <i className="fa-solid fa-briefcase text-2xl text-white group-hover:text-primary-100" />
              </div>
              <h3 className="text-xl font-bold text-white mb-3 group-hover:text-primary-100 transition-colors">
                Business Banking
              </h3>
              <p className="text-primary-100 leading-relaxed group-hover:text-white/90 transition-colors">
                Comprehensive banking solutions designed to help your business thrive and grow.
              </p>
            </a>

            <a
              href="/grants"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('grants');
              }}
              className="group relative bg-white/5 backdrop-blur-sm rounded-2xl p-6 text-center transition-all duration-500 hover:bg-white/10 hover:-translate-y-2 border border-white/10 hover:border-white/20 hover:shadow-2xl hover:shadow-white/10 block"
            >
              <div className="flex items-center justify-center w-20 h-20 bg-gradient-to-br from-white/20 to-white/10 rounded-2xl mb-6 mx-auto group-hover:scale-110 group-hover:rotate-6 transition-all duration-300 shadow-lg backdrop-blur-sm border border-white/20 group-hover:border-white/30">
                <i className="fa-solid fa-chart-pie text-2xl text-white group-hover:text-primary-100" />
              </div>
              <h3 className="text-xl font-bold text-white mb-3 group-hover:text-primary-100 transition-colors">
                Grants &amp; Aid
              </h3>
              <p className="text-primary-100 leading-relaxed group-hover:text-white/90 transition-colors">
                Explore community grants, education assistance, and strategic wealth support programs.
              </p>
            </a>

            <a
              href="/about"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('about');
              }}
              className="group relative bg-white/5 backdrop-blur-sm rounded-2xl p-6 text-center transition-all duration-500 hover:bg-white/10 hover:-translate-y-2 border border-white/10 hover:border-white/20 hover:shadow-2xl hover:shadow-white/10 block"
            >
              <div className="flex items-center justify-center w-20 h-20 bg-gradient-to-br from-white/20 to-white/10 rounded-2xl mb-6 mx-auto group-hover:scale-110 group-hover:rotate-6 transition-all duration-300 shadow-lg backdrop-blur-sm border border-white/20 group-hover:border-white/30">
                <i className="fa-solid fa-info-circle text-2xl text-white group-hover:text-primary-100" />
              </div>
              <h3 className="text-xl font-bold text-white mb-3 group-hover:text-primary-100 transition-colors">
                About Valtier Financial Group
              </h3>
              <p className="text-primary-100 leading-relaxed group-hover:text-white/90 transition-colors">
                Learn more about our commitment to exceptional banking services and community
                support.
              </p>
            </a>
          </div>
        </div>
      </section>

      <section className="relative py-16 lg:py-20 bg-gradient-to-br from-white via-gray-50 to-green-50 dark:from-gray-900 dark:via-gray-800 dark:to-green-900/20 overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-10 right-10 w-64 h-64 bg-green-200 dark:bg-green-800 rounded-full blur-3xl animate-pulse" />
          <div
            className="absolute bottom-10 left-10 w-80 h-80 bg-primary-200 dark:bg-primary-800 rounded-full blur-3xl animate-pulse"
            style={{ animationDelay: '500ms' }}
          />
        </div>
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <div className="order-2 lg:order-1">
              <div className="relative group">
                <div className="absolute -inset-4 bg-gradient-to-r from-green-500/20 to-primary-500/20 rounded-3xl blur-lg opacity-75 group-hover:opacity-100 transition-opacity duration-500" />
                <div className="relative rounded-3xl aspect-[4/3] overflow-hidden shadow-2xl group-hover:shadow-3xl transition-all duration-500 border border-white/20 dark:border-gray-700/50">
                  <img
                    alt="Happy family with financial security"
                    className="object-cover group-hover:scale-105 transition-transform duration-700"
                    data-nimg="fill"
                    decoding="async"
                    loading="lazy"
                    src="/images/valtier/valtier-f7e5d678.png"
                    style={{ position: 'absolute', height: '100%', width: '100%', inset: '0px', color: 'transparent' }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                </div>
              </div>
            </div>
            <div className="order-1 lg:order-2 space-y-6">
              <div className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-green-100 to-green-200 dark:from-green-900/50 dark:to-green-800/50 text-green-700 dark:text-green-300 rounded-full text-sm font-bold mb-6 shadow-lg backdrop-blur-sm border border-green-200/50 dark:border-green-700/50">
                <i className="fa-solid fa-dollar-sign mr-2 animate-pulse" />
                Get $200* With a Checking Account Built for You
              </div>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold bg-gradient-to-r from-gray-900 via-green-700 to-gray-900 dark:from-white dark:via-green-300 dark:to-white bg-clip-text text-transparent leading-tight">
                Start Building Your Financial Strength
              </h2>
              <p className="text-lg text-gray-600 dark:text-gray-300 leading-relaxed">
                For a limited time, get $200 when you open a qualifying new checking account built
                to help you reach your financial goals online or at any Valtier branch.
              </p>
              <div className="space-y-3">
                <div className="flex items-center space-x-3">
                  <div className="flex-shrink-0 w-6 h-6 bg-green-100 dark:bg-green-900/50 rounded-full flex items-center justify-center">
                    <i className="fa-solid fa-check text-green-600 dark:text-green-400 text-sm" />
                  </div>
                  <span className="text-gray-700 dark:text-gray-300 font-medium">
                    No minimum balance required
                  </span>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="flex-shrink-0 w-6 h-6 bg-green-100 dark:bg-green-900/50 rounded-full flex items-center justify-center">
                    <i className="fa-solid fa-check text-green-600 dark:text-green-400 text-sm" />
                  </div>
                  <span className="text-gray-700 dark:text-gray-300 font-medium">
                    Free online and mobile banking
                  </span>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="flex-shrink-0 w-6 h-6 bg-green-100 dark:bg-green-900/50 rounded-full flex items-center justify-center">
                    <i className="fa-solid fa-check text-green-600 dark:text-green-400 text-sm" />
                  </div>
                  <span className="text-gray-700 dark:text-gray-300 font-medium">
                    24/7 customer support
                  </span>
                </div>
              </div>
              <a
                className="inline-flex items-center px-8 py-4 bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white font-bold rounded-2xl transition-all duration-300 shadow-2xl hover:shadow-primary-500/25 hover:-translate-y-1 hover:scale-105 group"
                href={isAuthenticated ? '/accounts' : '/signup'}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(isAuthenticated ? 'accounts' : 'signup');
                }}
              >
                <i className="fa-solid fa-arrow-right mr-3 group-hover:translate-x-1 transition-transform" />
                {isAuthenticated ? 'Manage My Accounts' : 'Open Account Now'}
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="relative py-16 lg:py-20 bg-gradient-to-br from-slate-50 via-primary-50 to-teal-50 dark:from-gray-800 dark:via-primary-900/20 dark:to-teal-900/20 overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-20 left-20 w-72 h-72 bg-teal-200 dark:bg-teal-800 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-20 right-20 w-96 h-96 bg-primary-200 dark:bg-primary-800 rounded-full blur-3xl animate-float-delayed" />
        </div>
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <div className="space-y-6">
              <div className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-primary-100 to-teal-100 dark:from-primary-900/50 dark:to-teal-900/50 text-primary-700 dark:text-primary-300 rounded-full text-sm font-bold mb-4 shadow-lg backdrop-blur-sm border border-primary-200/50 dark:border-primary-700/50">
                <i className="fa-solid fa-handshake mr-2 animate-pulse" />
                Member-Focused Banking
              </div>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold bg-gradient-to-r from-gray-900 via-primary-700 to-teal-700 dark:from-white dark:via-primary-300 dark:to-teal-300 bg-clip-text text-transparent leading-tight">
                Building Strength Together
              </h2>
              <p className="text-lg text-gray-600 dark:text-gray-300 leading-relaxed">
                Valtier Financial Group is a full-service financial institution built on the
                foundation of supporting our members at every step of their financial journey
                through personalized service and competitive rates.
              </p>
              <div className="space-y-4">
                <div className="group flex items-start space-x-4 p-4 rounded-2xl bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm border border-gray-200/50 dark:border-gray-700/50 hover:bg-white/80 dark:hover:bg-gray-800/80 transition-all duration-300 hover:shadow-lg">
                  <div className="flex-shrink-0 w-10 h-10 bg-gradient-to-br from-primary-100 to-primary-200 dark:from-primary-900/50 dark:to-primary-800/50 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                    <i className="fa-solid fa-chart-line text-primary-600 dark:text-primary-400" />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900 dark:text-white mb-1">Competitive Rates</h4>
                    <p className="text-gray-600 dark:text-gray-300">
                      Better rates on savings, loans, and credit cards designed to maximize your
                      financial growth.
                    </p>
                  </div>
                </div>
                <div className="group flex items-start space-x-4 p-4 rounded-2xl bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm border border-gray-200/50 dark:border-gray-700/50 hover:bg-white/80 dark:hover:bg-gray-800/80 transition-all duration-300 hover:shadow-lg">
                  <div className="flex-shrink-0 w-10 h-10 bg-gradient-to-br from-teal-100 to-teal-200 dark:from-teal-900/50 dark:to-teal-800/50 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                    <i className="fa-solid fa-users text-teal-600 dark:text-teal-400" />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900 dark:text-white mb-1">Member-Focused</h4>
                    <p className="text-gray-600 dark:text-gray-300">
                      We put members first, not short-term speculation. Your financial strength is
                      our priority.
                    </p>
                  </div>
                </div>
                <div className="group flex items-start space-x-4 p-4 rounded-2xl bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm border border-gray-200/50 dark:border-gray-700/50 hover:bg-white/80 dark:hover:bg-gray-800/80 transition-all duration-300 hover:shadow-lg">
                  <div className="flex-shrink-0 w-10 h-10 bg-gradient-to-br from-purple-100 to-purple-200 dark:from-purple-900/50 dark:to-purple-800/50 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                    <i className="fa-solid fa-heart text-purple-600 dark:text-purple-400" />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900 dark:text-white mb-1">
                      Community Committed
                    </h4>
                    <p className="text-gray-600 dark:text-gray-300">
                      Supporting local communities and causes that matter to our members.
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="relative group rounded-2xl aspect-square overflow-hidden shadow-xl hover:shadow-2xl transition-all duration-500">
                <div className="relative rounded-2xl overflow-hidden h-full">
                  <img
                    alt="Team collaboration"
                    className="object-cover group-hover:scale-110 transition-transform duration-700"
                    data-nimg="fill"
                    decoding="async"
                    loading="lazy"
                    src="/images/valtier/valtier-d8fec85b.avif"
                    style={{ position: 'absolute', height: '100%', width: '100%', inset: '0px', color: 'transparent' }}
                  />
                </div>
              </div>
              <div className="relative group rounded-2xl aspect-[4/3] overflow-hidden shadow-xl hover:shadow-2xl transition-all duration-500">
                <div className="relative rounded-2xl overflow-hidden h-full">
                  <img
                    alt="Professional consultant"
                    className="object-cover group-hover:scale-110 transition-transform duration-700"
                    data-nimg="fill"
                    decoding="async"
                    loading="lazy"
                    src="/images/valtier/valtier-0199dfba.avif"
                    style={{ position: 'absolute', height: '100%', width: '100%', inset: '0px', color: 'transparent' }}
                  />
                </div>
              </div>
              <div className="relative group rounded-2xl aspect-[4/3] pt-8 overflow-hidden shadow-xl hover:shadow-2xl transition-all duration-500">
                <div className="relative rounded-2xl overflow-hidden h-full">
                  <img
                    alt="Banking technology"
                    className="object-cover group-hover:scale-110 transition-transform duration-700"
                    data-nimg="fill"
                    decoding="async"
                    loading="lazy"
                    src="/images/valtier/valtier-9ac997a9.avif"
                    style={{ position: 'absolute', height: '100%', width: '100%', inset: '0px', color: 'transparent' }}
                  />
                </div>
              </div>
              <div className="relative group rounded-2xl aspect-square overflow-hidden shadow-xl hover:shadow-2xl transition-all duration-500">
                <div className="relative rounded-2xl overflow-hidden h-full">
                  <img
                    alt="Community support"
                    className="object-cover group-hover:scale-110 transition-transform duration-700"
                    data-nimg="fill"
                    decoding="async"
                    loading="lazy"
                    src="/images/valtier/valtier-d5772c7c.avif"
                    style={{ position: 'absolute', height: '100%', width: '100%', inset: '0px', color: 'transparent' }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-12 lg:py-16 bg-white dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <h2 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white mb-3">
              Hear From Our Customers
            </h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-6 text-center">
              <div className="flex justify-center mb-3">
                <div className="flex space-x-1">
                  <i className="fa-solid fa-star text-yellow-400" />
                  <i className="fa-solid fa-star text-yellow-400" />
                  <i className="fa-solid fa-star text-yellow-400" />
                  <i className="fa-solid fa-star text-yellow-400" />
                  <i className="fa-solid fa-star text-yellow-400" />
                </div>
              </div>
              <p className="text-gray-600 dark:text-gray-300 mb-4 italic text-sm">
                &quot;I am impressed with the customer service and speed of payout.&quot;
              </p>
              <div className="flex items-center justify-center">
                <div className="w-10 h-10 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center mr-3">
                  <i className="fa-solid fa-user text-primary-600 dark:text-primary-400" />
                </div>
                <div className="text-left">
                  <div className="font-semibold text-gray-900 dark:text-white text-sm">
                    Sarah Morris
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">Verified Customer</div>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-6 text-center">
              <div className="flex justify-center mb-3">
                <div className="flex space-x-1">
                  <i className="fa-solid fa-star text-yellow-400" />
                  <i className="fa-solid fa-star text-yellow-400" />
                  <i className="fa-solid fa-star text-yellow-400" />
                  <i className="fa-solid fa-star text-yellow-400" />
                  <i className="fa-solid fa-star text-yellow-400" />
                </div>
              </div>
              <p className="text-gray-600 dark:text-gray-300 mb-4 italic text-sm">
                &quot;Excellent service and competitive rates. Highly recommended!&quot;
              </p>
              <div className="flex items-center justify-center">
                <div className="w-10 h-10 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center mr-3">
                  <i className="fa-solid fa-user text-primary-600 dark:text-primary-400" />
                </div>
                <div className="text-left">
                  <div className="font-semibold text-gray-900 dark:text-white text-sm">
                    John Davis
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">Business Owner</div>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-6 text-center">
              <div className="flex justify-center mb-3">
                <div className="flex space-x-1">
                  <i className="fa-solid fa-star text-yellow-400" />
                  <i className="fa-solid fa-star text-yellow-400" />
                  <i className="fa-solid fa-star text-yellow-400" />
                  <i className="fa-solid fa-star text-yellow-400" />
                  <i className="fa-solid fa-star text-yellow-400" />
                </div>
              </div>
              <p className="text-gray-600 dark:text-gray-300 mb-4 italic text-sm">
                &quot;The mobile app is fantastic and customer support is top-notch.&quot;
              </p>
              <div className="flex items-center justify-center">
                <div className="w-10 h-10 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center mr-3">
                  <i className="fa-solid fa-user text-primary-600 dark:text-primary-400" />
                </div>
                <div className="text-left">
                  <div className="font-semibold text-gray-900 dark:text-white text-sm">
                    Emily Johnson
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">Personal Banking</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-12 lg:py-16 bg-primary-50 dark:bg-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-4 gap-6">
            <div className="text-center lg:text-left">
              <div className="w-12 h-12 bg-primary-100 dark:bg-primary-900/30 rounded-xl flex items-center justify-center mx-auto lg:mx-0 mb-3">
                <i className="fa-solid fa-clock text-lg text-primary-600 dark:text-primary-400" />
              </div>
              <h3 className="font-bold text-gray-900 dark:text-white mb-2 text-sm">Banking Hours</h3>
              <p className="text-gray-600 dark:text-gray-300 text-xs">
                <span>Mon-Fri: 9AM-5PM<br /></span>
                <span>Sat: 9AM-1PM<br /></span>
                <span>Sun: Closed</span>
              </p>
            </div>
            <div className="text-center lg:text-left">
              <div className="w-12 h-12 bg-primary-100 dark:bg-primary-900/30 rounded-xl flex items-center justify-center mx-auto lg:mx-0 mb-3">
                <i className="fa-solid fa-phone text-lg text-primary-600 dark:text-primary-400" />
              </div>
              <h3 className="font-bold text-gray-900 dark:text-white mb-2 text-sm">Phone Banking</h3>
              <p className="text-gray-600 dark:text-gray-300 text-xs">
                <span>Available 24/7<br /></span>
                <span>Call: +1 (656) 587-7247<br /></span>
                <span>Call: +44 7882 752978</span>
              </p>
            </div>
            <div className="text-center lg:text-left">
              <div className="w-12 h-12 bg-primary-100 dark:bg-primary-900/30 rounded-xl flex items-center justify-center mx-auto lg:mx-0 mb-3">
                <i className="fa-solid fa-envelope text-lg text-primary-600 dark:text-primary-400" />
              </div>
              <h3 className="font-bold text-gray-900 dark:text-white mb-2 text-sm">Email Support</h3>
              <p className="text-gray-600 dark:text-gray-300 text-xs">
                <span>Response within 24hrs<br /></span>
                <span>support@valtierfinsgroup.com</span>
              </p>
            </div>
            <div className="text-center lg:text-left">
              <div className="w-12 h-12 bg-primary-100 dark:bg-primary-900/30 rounded-xl flex items-center justify-center mx-auto lg:mx-0 mb-3">
                <i className="fa-solid fa-shield-alt text-lg text-primary-600 dark:text-primary-400" />
              </div>
              <h3 className="font-bold text-gray-900 dark:text-white mb-2 text-sm">Help Center</h3>
              <p className="text-gray-600 dark:text-gray-300 text-xs mb-2">
                Disputes, wire traces &amp; card protection
              </p>
              <a
                href={isAuthenticated ? '/support' : '/contact'}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(isAuthenticated ? 'support' : 'contact');
                }}
                className="text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline"
              >
                Open Support Center →
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
