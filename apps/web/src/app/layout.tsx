import { useEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router";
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
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <main id="main" tabIndex={-1} ref={mainRef}>
        <Outlet />
      </main>
      <footer>
        <FictionalNotice />
      </footer>
    </>
  );
}
