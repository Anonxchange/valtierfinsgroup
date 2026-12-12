import { PageNavigateProps } from '../types/routes';

interface FooterProps extends PageNavigateProps {
  isAuthenticated?: boolean;
}

export function Footer({
  isAuthenticated = false,
  onNavigate,
  onUnavailableRoute,
}: FooterProps) {
  return (
    <footer className="relative bg-gradient-to-br from-slate-900 via-primary-900 to-slate-900 dark:from-gray-900 dark:via-primary-900 dark:to-gray-900 text-white py-16 mb-20 lg:mb-0 overflow-hidden">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-20 -left-20 w-40 h-40 bg-primary-600/20 rounded-full blur-3xl animate-pulse" />
        <div
          className="absolute top-1/2 -right-20 w-32 h-32 bg-teal-500/20 rounded-full blur-2xl animate-pulse"
          style={{ animationDelay: '1s' }}
        />
        <div
          className="absolute -bottom-20 left-1/3 w-36 h-36 bg-purple-600/20 rounded-full blur-3xl animate-pulse"
          style={{ animationDelay: '2s' }}
        />
      </div>
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
          <div className="lg:col-span-1">
            <div className="group mb-6">
              <div className="relative inline-block">
                <div className="absolute inset-0 bg-white/20 rounded-2xl blur-lg group-hover:bg-white/30 transition-all duration-300" />
                <div className="flex items-center">
                  <div className="relative flex shrink-0 items-center h-10">
                    <img
                      alt="Valtier Financial Group"
                      className="object-contain"
                      data-nimg="1"
                      decoding="async"
                      height="40"
                      src="/images/valtier/valtier-dd7340bf.png"
                      style={{ color: 'transparent' }}
                      width="150"
                    />
                  </div>
                </div>
              </div>
            </div>
            <p className="text-primary-100 mb-6 text-sm leading-relaxed">
              Building financial strength together with personalized banking solutions for every
              member. Your trusted partner in financial growth.
            </p>
            <div className="flex space-x-3">
              <a
                aria-label="Contact Valtier Support"
                className="group relative w-10 h-10 bg-gradient-to-br from-primary-600 to-primary-700 rounded-2xl flex items-center justify-center transition-all duration-300 hover:scale-110 hover:-translate-y-1 shadow-lg hover:shadow-xl"
                href="/contact"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('contact');
                }}
              >
                <i className="fa-solid fa-envelope text-sm group-hover:scale-110 transition-transform duration-300" />
              </a>
              <a
                aria-label="Call 24/7 Phone Banking"
                className="group relative w-10 h-10 bg-gradient-to-br from-primary-600 to-primary-700 rounded-2xl flex items-center justify-center transition-all duration-300 hover:scale-110 hover:-translate-y-1 shadow-lg hover:shadow-xl"
                href="tel:+16565877247"
              >
                <i className="fa-solid fa-phone text-sm group-hover:scale-110 transition-transform duration-300" />
              </a>
              <a
                aria-label="About Valtier Financial Group"
                className="group relative w-10 h-10 bg-gradient-to-br from-primary-600 to-primary-700 rounded-2xl flex items-center justify-center transition-all duration-300 hover:scale-110 hover:-translate-y-1 shadow-lg hover:shadow-xl"
                href="/about"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('about');
                }}
              >
                <i className="fa-solid fa-university text-sm group-hover:scale-110 transition-transform duration-300" />
              </a>
              <a
                aria-label="Help Center"
                className="group relative w-10 h-10 bg-gradient-to-br from-primary-600 to-primary-700 rounded-2xl flex items-center justify-center transition-all duration-300 hover:scale-110 hover:-translate-y-1 shadow-lg hover:shadow-xl"
                href={isAuthenticated ? '/support' : '/contact'}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(isAuthenticated ? 'support' : 'contact');
                }}
              >
                <i className="fa-solid fa-shield-alt text-sm group-hover:scale-110 transition-transform duration-300" />
              </a>
            </div>
          </div>

          <div>
            <h4 className="font-bold mb-6 text-white flex items-center">
              <div className="w-1 h-6 bg-gradient-to-b from-primary-400 to-primary-600 rounded-full mr-3" />
              Quick Links
            </h4>
            <ul className="space-y-3">
              <li>
                <a
                  className="group flex items-center text-primary-100 hover:text-white transition-all duration-300 text-sm"
                  href="/about"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('about');
                  }}
                >
                  <i className="fa-solid fa-chevron-right text-xs mr-3 text-primary-400 group-hover:translate-x-1 transition-transform duration-300" />
                  <span className="group-hover:translate-x-1 transition-transform duration-300">
                    About Us
                  </span>
                </a>
              </li>
              <li>
                <a
                  className="group flex items-center text-primary-100 hover:text-white transition-all duration-300 text-sm"
                  href="/chart"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('personal');
                  }}
                >
                  <i className="fa-solid fa-chevron-right text-xs mr-3 text-primary-400 group-hover:translate-x-1 transition-transform duration-300" />
                  <span className="group-hover:translate-x-1 transition-transform duration-300">
                    Services
                  </span>
                </a>
              </li>
              <li>
                <a
                  className="group flex items-center text-primary-100 hover:text-white transition-all duration-300 text-sm"
                  href="/grants"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('grants');
                  }}
                >
                  <i className="fa-solid fa-chevron-right text-xs mr-3 text-primary-400 group-hover:translate-x-1 transition-transform duration-300" />
                  <span className="group-hover:translate-x-1 transition-transform duration-300">
                    Grants &amp; Aid
                  </span>
                </a>
              </li>
              <li>
                <a
                  className="group flex items-center text-primary-100 hover:text-white transition-all duration-300 text-sm"
                  href="/contact"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('contact');
                  }}
                >
                  <i className="fa-solid fa-chevron-right text-xs mr-3 text-primary-400 group-hover:translate-x-1 transition-transform duration-300" />
                  <span className="group-hover:translate-x-1 transition-transform duration-300">
                    Contact
                  </span>
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold mb-6 text-white flex items-center">
              <div className="w-1 h-6 bg-gradient-to-b from-teal-400 to-teal-600 rounded-full mr-3" />
              Services
            </h4>
            <ul className="space-y-3">
              <li>
                <a
                  className="group flex items-center text-primary-100 hover:text-white transition-all duration-300 text-sm"
                  href="/chart"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('personal');
                  }}
                >
                  <i className="fa-solid fa-chevron-right text-xs mr-3 text-teal-400 group-hover:translate-x-1 transition-transform duration-300" />
                  <span className="group-hover:translate-x-1 transition-transform duration-300">
                    Personal Banking
                  </span>
                </a>
              </li>
              <li>
                <a
                  className="group flex items-center text-primary-100 hover:text-white transition-all duration-300 text-sm"
                  href="/alerts"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('alerts');
                  }}
                >
                  <i className="fa-solid fa-chevron-right text-xs mr-3 text-teal-400 group-hover:translate-x-1 transition-transform duration-300" />
                  <span className="group-hover:translate-x-1 transition-transform duration-300">
                    Business Banking
                  </span>
                </a>
              </li>
              <li>
                <a
                  className="group flex items-center text-primary-100 hover:text-white transition-all duration-300 text-sm"
                  href="/send-money"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('loans');
                  }}
                >
                  <i className="fa-solid fa-chevron-right text-xs mr-3 text-teal-400 group-hover:translate-x-1 transition-transform duration-300" />
                  <span className="group-hover:translate-x-1 transition-transform duration-300">
                    Loans &amp; Credit
                  </span>
                </a>
              </li>
              <li>
                <a
                  className="group flex items-center text-primary-100 hover:text-white transition-all duration-300 text-sm"
                  href="/cards"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('cards');
                  }}
                >
                  <i className="fa-solid fa-chevron-right text-xs mr-3 text-teal-400 group-hover:translate-x-1 transition-transform duration-300" />
                  <span className="group-hover:translate-x-1 transition-transform duration-300">
                    Cards
                  </span>
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold mb-6 text-white flex items-center">
              <div className="w-1 h-6 bg-gradient-to-b from-purple-400 to-purple-600 rounded-full mr-3" />
              Member Services
            </h4>
            <ul className="space-y-3">
              <li>
                <a
                  className="group flex items-center text-primary-100 hover:text-white transition-all duration-300 text-sm"
                  href={isAuthenticated ? '/dashboard' : '/login'}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(isAuthenticated ? 'dashboard' : 'login');
                  }}
                >
                  <i className="fa-solid fa-chevron-right text-xs mr-3 text-purple-400 group-hover:translate-x-1 transition-transform duration-300" />
                  <span className="group-hover:translate-x-1 transition-transform duration-300">
                    {isAuthenticated ? 'My Dashboard' : 'Online Banking'}
                  </span>
                </a>
              </li>
              <li>
                <a
                  className="group flex items-center text-primary-100 hover:text-white transition-all duration-300 text-sm"
                  href={isAuthenticated ? '/support' : '/contact'}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(isAuthenticated ? 'support' : 'contact');
                  }}
                >
                  <i className="fa-solid fa-chevron-right text-xs mr-3 text-purple-400 group-hover:translate-x-1 transition-transform duration-300" />
                  <span className="group-hover:translate-x-1 transition-transform duration-300">
                    Help Center
                  </span>
                </a>
              </li>
              <li>
                <a
                  className="group flex items-center text-primary-100 hover:text-white transition-all duration-300 text-sm"
                  href="/deposit"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(isAuthenticated ? 'deposit' : 'login');
                  }}
                >
                  <i className="fa-solid fa-chevron-right text-xs mr-3 text-purple-400 group-hover:translate-x-1 transition-transform duration-300" />
                  <span className="group-hover:translate-x-1 transition-transform duration-300">
                    Deposits &amp; Routing
                  </span>
                </a>
              </li>
              <li>
                <a
                  className="group flex items-center text-primary-100 hover:text-white transition-all duration-300 text-sm"
                  href={isAuthenticated ? '/profile' : '/login'}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(isAuthenticated ? 'profile' : 'login');
                  }}
                >
                  <i className="fa-solid fa-chevron-right text-xs mr-3 text-purple-400 group-hover:translate-x-1 transition-transform duration-300" />
                  <span className="group-hover:translate-x-1 transition-transform duration-300">
                    Security Center
                  </span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-primary-700/50 pt-8">
          <div className="flex flex-col lg:flex-row justify-between items-center space-y-4 lg:space-y-0">
            <div className="flex flex-col sm:flex-row items-center space-y-2 sm:space-y-0 sm:space-x-6">
              <p className="text-primary-100 text-sm">
                © 2026 Valtier Financial Group. All rights reserved.
              </p>
              <div className="flex items-center space-x-2 text-primary-200 text-xs">
                <i className="fa-solid fa-shield-alt text-green-400" />
                <span>FDIC Insured</span>
                <span className="text-primary-400">•</span>
                <i className="fa-solid fa-lock text-blue-400" />
                <span>256-bit SSL</span>
              </div>
            </div>
            <div className="flex flex-wrap justify-center lg:justify-end space-x-6">
              <a
                className="text-primary-100 hover:text-white text-sm transition-colors duration-300 hover:underline"
                href="/privacy"
                onClick={(e) => {
                  e.preventDefault();
                  onUnavailableRoute('Privacy Policy', '/privacy');
                }}
              >
                Privacy Policy
              </a>
              <a
                className="text-primary-100 hover:text-white text-sm transition-colors duration-300 hover:underline"
                href="/terms-of-service"
                onClick={(e) => {
                  e.preventDefault();
                  onUnavailableRoute('Terms of Service', '/terms-of-service');
                }}
              >
                Terms of Service
              </a>
              <a
                className="text-primary-100 hover:text-white text-sm transition-colors duration-300 hover:underline"
                href="/contact"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('contact');
                }}
              >
                Accessibility
              </a>
              <a
                className="text-primary-100 hover:text-white text-sm transition-colors duration-300 hover:underline"
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('home');
                }}
              >
                Home
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
