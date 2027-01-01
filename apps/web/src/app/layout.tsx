import { useEffect, useRef } from "react";
import { Link, Outlet, useLocation } from "react-router";
import logo from "../assets/gale-logo-full-reverse.svg";
import { FictionalNotice } from "./fictional-notice.tsx";

export function Layout() {
  const mainRef = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  const previousPathname = useRef(pathname);

  // Move focus to the new content after client-side navigation (WCAG 2.4.3).
  useEffect(() => {
    if (previousPathname.current === pathname) return;
    previousPathname.current = pathname;
    mainRef.current?.focus();
  }, [pathname]);

  return (
    <>
      <a
        className="absolute top-2 left-4 z-10 -translate-y-20 rounded-md bg-card px-4 py-2.5 font-semibold text-card-foreground focus:translate-y-0"
        href="#main"
      >
        Skip to main content
      </a>
      <header>
        <FictionalNotice />
        <div className="on-ink">
          <div className="page-width py-4">
            <Link to="/" className="inline-block rounded-md py-1">
              <img src={logo} alt="Gale Institute" width="154" height="42" />
            </Link>
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1} ref={mainRef}>
        <Outlet />
      </main>
    </>
  );
}
