'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  Menu,
  X,
  Search,
  Megaphone,
  MessageSquare,
  MapPin,
  Compass,
  Info,
  Mail,
} from 'lucide-react';

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleToggleRail = () => {
    if (pathname === '/') {
      window.dispatchEvent(new CustomEvent('sig-toggle-rail'));
    } else {
      setMobileMenuOpen((v) => !v);
    }
  };

  const handleQuickSearch = () => {
    if (pathname === '/') {
      window.dispatchEvent(new CustomEvent('sig-open-quick-search'));
    } else {
      router.push('/?quicksearch=1');
    }
  };

  return (
    <header
      className="sticky top-0 z-[1000] h-12 border-b border-black/30 text-white shadow-md select-none"
      style={{
        background: 'linear-gradient(90deg, #0b2f5b 0%, #1557a0 48%, #0c3666 100%)',
      }}
    >
      <div className="flex h-full items-center justify-between pr-3 sm:pr-5">
        {/* Left: Hamburger + Circular GIS Emblem + Brand Title (FIRMS style) */}
        <div className="flex h-full items-center">
          <button
            type="button"
            onClick={handleToggleRail}
            className="flex h-12 w-[52px] shrink-0 items-center justify-center border-r border-white/10 text-white/90 transition-colors hover:bg-black/20 hover:text-white"
            title={pathname === '/' ? 'Buka/tutup panel peta' : 'Menu navigasi'}
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <Link href="/" className="ml-3 flex items-center gap-2.5 group">
            <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-white/85 bg-gradient-to-br from-sky-400 via-blue-600 to-blue-900 shadow-inner transition-transform group-hover:scale-105">
              <MapPin className="h-4 w-4 text-white drop-shadow" />
            </div>
            <div className="leading-none">
              <span className="block text-[15px] font-extrabold tracking-wider text-white sm:text-base">
                SIG KOST
              </span>
              <span className="mt-0.5 hidden text-[10.5px] font-medium tracking-wide text-white/80 sm:block">
                Sistem Informasi Geografis Kost Palembang
              </span>
            </div>
          </Link>
        </div>

        {/* Right: Quick Search, Tentang (Announcements style), Kontak (Feedback style) */}
        <div className="flex items-center gap-1 sm:gap-3">
          <button
            type="button"
            onClick={handleQuickSearch}
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold text-white/95 transition-colors hover:bg-white/15"
            title="Pencarian cepat kost & lokasi"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-sky-500/90 text-white shadow-sm ring-1 ring-white/40">
              <Search className="h-3.5 w-3.5" />
            </span>
            <span className="hidden sm:inline">Quick Search</span>
          </button>

          <Link
            href="/about"
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              pathname === '/about'
                ? 'bg-black/30 text-amber-300'
                : 'text-white/90 hover:bg-white/15 hover:text-white'
            }`}
          >
            <Megaphone className="h-4 w-4 text-amber-300" />
            <span className="hidden md:inline">Tentang SIG</span>
          </Link>

          <Link
            href="/contact"
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              pathname === '/contact'
                ? 'bg-black/30 text-white'
                : 'text-white/90 hover:bg-white/15 hover:text-white'
            }`}
          >
            <MessageSquare className="h-4 w-4 text-white/90" />
            <span className="hidden md:inline">Kontak &amp; Feedback</span>
          </Link>
        </div>
      </div>

      {/* Mobile Dropdown for non-map pages */}
      {mobileMenuOpen && pathname !== '/' && (
        <div className="border-b border-black/30 bg-[#1b1d21] px-4 py-3 shadow-xl md:hidden">
          <nav className="flex flex-col gap-1">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
            >
              <Compass className="h-4 w-4 text-sky-400" />
              Peta Interaktif
            </Link>
            <Link
              href="/about"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
            >
              <Info className="h-4 w-4 text-amber-300" />
              Tentang &amp; Metodologi SIG
            </Link>
            <Link
              href="/contact"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
            >
              <Mail className="h-4 w-4 text-sky-300" />
              Kontak &amp; Feedback
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
