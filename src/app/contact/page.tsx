import type { Metadata } from 'next';
import Link from 'next/link';
import Footer from '@/components/layout/Footer';
import ContactForm from '@/components/contact/ContactForm';
import MiniCampusMapWrapper from '@/components/contact/MiniCampusMapWrapper';
import {
  ArrowLeft,
  Mail,
  MapPin,
  Clock,
  MessageSquare,
  Download,
  ExternalLink,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'Kontak & Feedback — TelusuriKost Palembang',
  description:
    'Hubungi pengembang TelusuriKost Palembang untuk masukan, koreksi data kost, atau usulan penambahan lokasi kost baru.',
};

export default function ContactPage() {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col bg-slate-50">
      <main className="flex-1">
        {/* Deep Royal-Blue Cartographic Hero */}
        <section
          className="relative overflow-hidden pb-24 pt-8 text-white"
          style={{
            background: 'linear-gradient(135deg, #071d3a 0%, #0e3a6e 52%, #1557a0 100%)',
          }}
        >
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.14]"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.35) 1px, transparent 1px)',
              backgroundSize: '48px 48px',
            }}
          />
          <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-sky-400/20 blur-3xl" />

          <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            {/* Back Button */}
            <Link
              href="/"
              className="group inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition-all hover:border-white/35 hover:bg-white/20"
            >
              <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
              Kembali ke Peta Interaktif
            </Link>

            <div className="mt-7 max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-sky-300/30 bg-sky-400/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-sky-200">
                <MessageSquare className="h-3.5 w-3.5" />
                Kontak &amp; Feedback
              </div>
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
                Hubungi Pengembang TelusuriKost
              </h1>
              <p className="mt-3.5 text-sm leading-relaxed text-slate-200/90 sm:text-base">
                Menemukan perubahan tarif kost, titik lokasi yang perlu dikoreksi, atau ingin
                mengusulkan kost baru di Kota Palembang? Kirimkan pesan atau laporan pembaruan
                langsung melalui formulir di bawah ini.
              </p>
            </div>
          </div>
        </section>

        {/* Overlapping Main Content Grid */}
        <section className="relative z-10 mx-auto -mt-14 max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
          <div className="grid gap-7 lg:grid-cols-12">
            {/* Left Column: Developer Profile + Mini Map */}
            <div className="space-y-6 lg:col-span-5">
              {/* Developer Profile Card */}
              <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-lg shadow-slate-900/5">
                <div className="flex items-center gap-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-blue-50/50 p-6">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0b2f5b] to-[#1557a0] text-lg font-extrabold tracking-wide text-white shadow-md shadow-blue-900/20">
                    MA
                  </div>
                  <div className="min-w-0">
                    <span className="inline-block rounded-full bg-blue-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#1557a0]">
                      Pengembang
                    </span>
                    <h2 className="mt-1 truncate text-base font-extrabold text-slate-900">
                      Muhammad Arifin
                    </h2>
                    <p className="font-mono text-xs font-medium text-slate-500">
                      NIM 23021450010
                    </p>
                  </div>
                </div>

                <div className="space-y-4 p-6">
                  <a
                    href="mailto:mhmmadaarifin27@gmail.com"
                    className="group flex items-center justify-between gap-3 rounded-2xl border border-blue-100 bg-blue-50/50 p-3.5 transition-all hover:border-blue-300 hover:bg-blue-50"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1557a0] text-white shadow-xs">
                        <Mail className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Email Kontak
                        </p>
                        <p className="truncate text-xs font-bold text-[#1557a0]">
                          mhmmadaarifin27@gmail.com
                        </p>
                      </div>
                    </div>
                    <ExternalLink className="h-4 w-4 shrink-0 text-slate-400 transition-colors group-hover:text-[#1557a0]" />
                  </a>

                  <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#1557a0] shadow-2xs">
                      <MapPin className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">Wilayah Pemetaan</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                        Kota Palembang &amp; Sekitarnya (Seberang Ulu, Ilir Barat, Jakabaring,
                        Rambutan, Sukarami), Sumatera Selatan.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#1557a0] shadow-2xs">
                      <Clock className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">Dataset Terbuka (WGS84)</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                        154 titik kost terverifikasi dalam format standar GeoJSON siap unduh.
                      </p>
                      <a
                        href="/data/kost.geojson"
                        download="sig-kost-palembang.geojson"
                        className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-[#1557a0] hover:underline"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Unduh sig-kost-palembang.geojson
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              {/* Mini Map Card */}
              <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-[#1557a0]" />
                    <p className="text-xs font-bold text-slate-800">
                      Cakupan Kampus &amp; Area Palembang
                    </p>
                  </div>
                  <Link
                    href="/"
                    className="text-[11px] font-semibold text-[#1557a0] hover:underline"
                  >
                    Buka peta penuh →
                  </Link>
                </div>
                <div className="p-3">
                  <MiniCampusMapWrapper />
                </div>
              </div>
            </div>

            {/* Right Column: Contact Form */}
            <div className="lg:col-span-7">
              <ContactForm />
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
