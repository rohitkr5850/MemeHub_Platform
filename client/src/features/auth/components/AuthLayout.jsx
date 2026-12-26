import { useEffect } from "react";
import { motion } from "framer-motion";
import BookmarkBorderRounded from "@mui/icons-material/BookmarkBorderRounded";
import ForumOutlined from "@mui/icons-material/ForumOutlined";
import GroupsOutlined from "@mui/icons-material/GroupsOutlined";

import BrandMark from "@/shared/components/ui/BrandMark";

const communityFeatures = [
  { icon: BookmarkBorderRounded, label: "Keep the memes you love" },
  { icon: ForumOutlined, label: "Join the conversation" },
  { icon: GroupsOutlined, label: "Find your meme community" },
];

const AuthLayout = ({ title, subtitle, panelTitle, panelDescription, footer, children }) => {
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => window.scrollTo({ top: 0, left: 0, behavior: "auto" }));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  return (
  <main className="w-full pb-12 pt-5 sm:pt-8">
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="grid overflow-hidden rounded-3xl border border-base-300 bg-base-100 shadow-xl shadow-base-content/5 lg:grid-cols-[minmax(300px,0.9fr)_minmax(0,1.1fr)]"
    >
      <aside className="relative isolate overflow-hidden bg-gradient-to-br from-primary-500 via-primary-600 to-primary-700 p-7 text-white sm:p-10 lg:p-12">
        <div aria-hidden="true" className="absolute -right-20 -top-20 -z-10 h-64 w-64 rounded-full border border-white/15" />
        <div aria-hidden="true" className="absolute -bottom-32 -left-28 -z-10 h-72 w-72 rounded-full border border-white/15" />

        <div className="flex items-center gap-3">
          <BrandMark className="h-11 w-11 rounded-2xl" />
          <div>
            <p className="font-display text-xl font-extrabold leading-none">MemeHub</p>
            <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.2em] text-white/70">Your meme community</p>
          </div>
        </div>

        <div className="mt-10 max-w-sm sm:mt-16">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-white/70">A good place to laugh</p>
          <h2 className="font-display text-3xl font-bold leading-tight sm:text-4xl">{panelTitle}</h2>
          <p className="mt-4 text-sm leading-6 text-white/80 sm:text-base">{panelDescription}</p>
        </div>

        <ul className="mt-8 space-y-4 sm:mt-10">
          {communityFeatures.map(({ icon: Icon, label }) => (
            <li key={label} className="flex items-center gap-3 text-sm font-medium text-white/90">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/15">
                <Icon fontSize="small" aria-hidden="true" />
              </span>
              {label}
            </li>
          ))}
        </ul>
      </aside>

      <section className="p-6 sm:p-10 lg:p-12">
        <div className="mx-auto w-full max-w-md">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-600">MEMEHUB ACCOUNT</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">{title}</h1>
          <p className="mt-2 text-sm leading-6 text-base-content/60">{subtitle}</p>

          <div className="mt-8">{children}</div>

          <div className="mt-7 border-t border-base-300 pt-5 text-center text-sm text-base-content/65">
            {footer}
          </div>
        </div>
      </section>
    </motion.div>
  </main>
  );
};

export default AuthLayout;
