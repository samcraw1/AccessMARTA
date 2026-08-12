import { Link, useLocation } from "react-router-dom";

export default function Header() {
  const { pathname } = useLocation();
  return (
    <header className="sticky top-0 z-10 bg-marta-ink text-white shadow-sm">
      <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <LogoMark />
          <div className="leading-tight">
            <div className="text-lg font-semibold tracking-tight">
              AccessMARTA
            </div>
            <div className="text-[11px] text-white/60 -mt-0.5 hidden xs:block">
              Accessible routes. Reliable rides.
            </div>
          </div>
        </Link>
        <nav className="flex items-center gap-4">
          {pathname !== "/map" && (
            <Link
              to="/map"
              className="text-sm text-white/80 hover:text-white"
            >
              System map
            </Link>
          )}
          {pathname !== "/" && (
            <Link
              to="/"
              className="text-sm text-white/80 hover:text-white underline underline-offset-4"
            >
              New trip
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}

function LogoMark() {
  return (
    <div
      aria-hidden
      className="h-8 w-8 rounded-full bg-gradient-to-br from-marta-blue via-marta-green to-marta-gold flex items-center justify-center text-marta-ink font-black text-sm ring-2 ring-white/20"
    >
      A
    </div>
  );
}
