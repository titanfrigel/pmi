import { useEffect, useRef } from "react";
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from "react-router";
import logo from "../assets/gale-logo-full-reverse.svg";
import { AccountMenu } from "../features/account/account-menu.tsx";
import { FictionalNotice } from "./fictional-notice.tsx";

const navLinkClass =
  "flex min-h-11 items-center border-b-3 border-transparent px-3 font-medium text-muted-foreground hover:text-foreground aria-[current]:border-primary aria-[current]:font-semibold aria-[current]:text-foreground";

export function Layout() {
  const mainRef = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  const previousPathname = useRef(pathname);

  // Move focus to the new content after client-side navigation (WCAG 2.4.3); ScrollRestoration scrolls.
  useEffect(() => {
    if (previousPathname.current === pathname) return;
    previousPathname.current = pathname;
    mainRef.current?.focus({ preventScroll: true });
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
        <div className="on-ink border-b border-on-ink/15">
          <div className="page-width flex flex-wrap gap-x-3">
            <Link to="/" className="my-4 rounded-md py-1">
              <img src={logo} alt="Gale Institute" width="154" height="42" />
            </Link>
            <nav aria-label="Main" className="-ml-3 flex">
              <NavLink to="/" className={navLinkClass}>
                Home
              </NavLink>
              <NavLink to="/destinations" className={navLinkClass}>
                Destinations
              </NavLink>
            </nav>
            <div className="ml-auto flex flex-wrap items-center gap-3 py-3">
              <AccountMenu />
            </div>
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1} ref={mainRef}>
        <Outlet />
      </main>
      <ScrollRestoration />
    </>
  );
}
