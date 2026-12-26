import { ArrowUpRight, Heart, PlusCircle, Sparkles, ThumbsUp, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';

import BrandMark from '@/shared/components/ui/BrandMark';
import { useAuth } from '@/features/auth/hooks/useAuth';

const footerLinkClass =
  'group inline-flex min-h-9 items-center gap-1.5 rounded-md text-sm font-medium text-base-content/65 transition-colors hover:text-primary-600 focus-visible:text-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500';

function FooterLink({ to, children }) {
  return (
    <Link to={to} className={footerLinkClass}>
      <span>{children}</span>
      <ArrowUpRight
        size={13}
        aria-hidden="true"
        className="-translate-x-1 opacity-0 transition duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
      />
    </Link>
  );
}

function Footer() {
  const currentYear = new Date().getFullYear();
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading || isAuthenticated) return null;

  return (
    <footer className="relative mt-auto border-t border-base-300 bg-base-200/80 text-base-content">
      <div className="mx-auto w-full max-w-7xl px-4 pb-5 pt-8 sm:px-6 sm:pt-10 lg:px-8">
        <div className="grid grid-cols-1 gap-8 border-b border-base-content/10 pb-8 sm:grid-cols-2 sm:gap-x-10 sm:gap-y-8 lg:grid-cols-4 lg:gap-12">
          <div>
            <Link
              to="/"
              aria-label="MemeHub home"
              className="group inline-flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-base-200"
            >
              <BrandMark iconSize={22} className="h-10 w-10 rounded-[14px] transition duration-200 group-hover:-rotate-3 group-hover:scale-105" />
              <span className="font-display text-xl font-extrabold tracking-tight text-base-content">
                Meme<span className="text-primary-500">Hub</span>
              </span>
            </Link>

            <p className="mt-3 max-w-sm text-sm leading-6 text-base-content/65">
              Create, share, and discover memes with a community that gets the joke.
            </p>

            <Link
              to="/register"
              className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary-500 px-4 text-sm font-bold text-white shadow-sm shadow-primary-500/20 transition hover:-translate-y-0.5 hover:bg-primary-600 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-base-200"
            >
              <PlusCircle size={16} aria-hidden="true" />
              Sign up
            </Link>
          </div>

          <nav aria-label="Explore MemeHub">
            <h2 className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-base-content/45">
              Explore
            </h2>
            <ul className="space-y-1">
              <li><FooterLink to="/">Home feed</FooterLink></li>
              <li><FooterLink to="/register">Share a meme</FooterLink></li>
            </ul>
          </nav>

          <section aria-labelledby="community-heading">
            <h2 id="community-heading" className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-base-content/45">
              Around the hub
            </h2>
            <ul className="space-y-3">
              <li className="flex items-start gap-2.5">
                <Sparkles size={16} className="mt-0.5 shrink-0 text-primary-500" aria-hidden="true" />
                <span className="text-sm leading-5 text-base-content/70">Fresh memes from the community</span>
              </li>
              <li className="flex items-start gap-2.5">
                <ThumbsUp size={16} className="mt-0.5 shrink-0 text-primary-500" aria-hidden="true" />
                <span className="text-sm leading-5 text-base-content/70">Vote for the ones that land</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Trophy size={16} className="mt-0.5 shrink-0 text-primary-500" aria-hidden="true" />
                <span className="text-sm leading-5 text-base-content/70">See what’s climbing this week</span>
              </li>
            </ul>
          </section>

          <nav aria-label="Account links">
            <h2 className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-base-content/45">
              Your account
            </h2>
            <ul className="space-y-1">
              <li><FooterLink to="/login">Log in</FooterLink></li>
              <li><FooterLink to="/register">Create account</FooterLink></li>
            </ul>
          </nav>
        </div>

        <div className="flex justify-center pt-4 text-xs text-base-content/50">
          <div className="flex flex-col items-start gap-2.5 sm:flex-row sm:items-center sm:gap-6">
            <p>© {currentYear} MemeHub. All laughs reserved.</p>
            <p className="inline-flex items-center gap-1.5">
              <span>Crafted with</span>
              <Heart size={13} className="fill-primary-500 text-primary-500" aria-hidden="true" />
              <span>by Meme Enthusiast Rohit</span>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
