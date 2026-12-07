'use client';

import { useState, type FormEvent } from 'react';
import {
  Send,
  CheckCircle2,
  Mail,
  Copy,
  Check,
  FileEdit,
  MapPinPlus,
  MessageCircle,
} from 'lucide-react';

type Topic = 'koreksi' | 'usul_kost' | 'umum';

const TOPIC_OPTIONS: {
  id: Topic;
  title: string;
  desc: string;
  subject: string;
  icon: typeof FileEdit;
}[] = [
  {
    id: 'koreksi',
    title: 'Koreksi Data',
    desc: 'Harga/koordinat berubah',
    subject: 'Laporan Koreksi Data / Harga Kost',
    icon: FileEdit,
  },
  {
    id: 'usul_kost',
    title: 'Usul Kost Baru',
    desc: 'Tambah lokasi kost',
    subject: 'Usulan Penambahan Kost Baru',
    icon: MapPinPlus,
  },
  {
    id: 'umum',
    title: 'Masukan Umum',
    desc: 'Saran & pertanyaan',
    subject: 'Pertanyaan & Masukan Umum',
    icon: MessageCircle,
  },
];

export default function ContactForm() {
  const [nama, setNama] = useState('');
  const [email, setEmail] = useState('');
  const [topik, setTopik] = useState<Topic>('koreksi');
  const [namaKost, setNamaKost] = useState('');
  const [koordinat, setKoordinat] = useState('');
  const [pesan, setPesan] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);

  const activeTopic = TOPIC_OPTIONS.find((t) => t.id === topik) ?? TOPIC_OPTIONS[0];

  const formattedBody = [
    `Topik: ${activeTopic.subject}`,
    `Pengirim: ${nama} (${email})`,
    namaKost ? `Nama Kost: ${namaKost}` : null,
    koordinat ? `Koordinat: ${koordinat}` : null,
    '',
    'Pesan:',
    pesan,
  ]
    .filter((v) => v !== null)
    .join('\n');

  const mailtoHref = `mailto:mhmmadaarifin27@gmail.com?subject=${encodeURIComponent(
    `[SIG Kost Palembang] ${activeTopic.subject}`
  )}&body=${encodeURIComponent(formattedBody)}`;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(formattedBody);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  if (submitted) {
    return (
      <div className="rounded-3xl border border-emerald-200 bg-white p-6 shadow-lg shadow-slate-900/5 sm:p-8">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-600/20">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-lg font-extrabold text-slate-900">Pesan Siap Dikirim!</h3>
            <p className="text-xs text-slate-500">
              Terima kasih, <strong className="text-slate-700">{nama}</strong>. Klik tombol di bawah
              untuk mengirim ke <span className="font-semibold text-[#1557a0]">mhmmadaarifin27@gmail.com</span>{' '}
              atau salin ringkasannya.
            </p>
          </div>
        </div>

        <pre className="mt-5 whitespace-pre-wrap rounded-2xl border border-slate-200 bg-slate-50 p-4 font-sans text-xs leading-relaxed text-slate-700">
          {formattedBody}
        </pre>

        <div className="mt-5 flex flex-wrap gap-2.5">
          <a
            href={mailtoHref}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1557a0] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#1d66b8]"
          >
            <Mail className="h-4 w-4" />
            Kirim via Aplikasi Email
          </a>
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Ringkasan Tersalin' : 'Salin Pesan'}
          </button>
          <button
            type="button"
            onClick={() => {
              setSubmitted(false);
              setPesan('');
              setNamaKost('');
              setKoordinat('');
            }}
            className="inline-flex items-center gap-1 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
          >
            Buat Pesan Baru
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-3xl border border-slate-200/90 bg-white p-6 shadow-lg shadow-slate-900/5 sm:p-8"
    >
      <div className="border-b border-slate-100 pb-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#1557a0]">
          Formulir Laporan &amp; Pesan
        </p>
        <h2 className="mt-1 text-xl font-extrabold text-slate-900">
          Kirim Masukan atau Pembaruan Data Kost
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          Bantu jaga akurasi peta SIG Kost Palembang dengan melaporkan perubahan tarif, alamat, atau
          lokasi kost baru.
        </p>
      </div>

      {/* Category Cards */}
      <div className="space-y-2">
        <label className="block text-xs font-bold text-slate-700">Pilih Kategori</label>
        <div className="grid gap-2.5 sm:grid-cols-3">
          {TOPIC_OPTIONS.map((opt) => {
            const active = topik === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTopik(opt.id)}
                className={`flex flex-col items-start rounded-2xl border p-3.5 text-left transition-all ${
                  active
                    ? 'border-[#1557a0] bg-blue-50/80 ring-2 ring-blue-500/15'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                    active ? 'bg-[#1557a0] text-white' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  <opt.icon className="h-4 w-4" />
                </span>
                <span
                  className={`mt-2.5 text-xs font-bold ${
                    active ? 'text-[#0b2f5b]' : 'text-slate-800'
                  }`}
                >
                  {opt.title}
                </span>
                <span className="mt-0.5 text-[11px] text-slate-500">{opt.desc}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sender Inputs */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="contact-nama" className="block text-xs font-bold text-slate-700">
            Nama Lengkap <span className="text-rose-500">*</span>
          </label>
          <input
            id="contact-nama"
            type="text"
            required
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            placeholder="Contoh: Budi Santoso"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:border-[#1557a0] focus:bg-white focus:outline-none focus:ring-3 focus:ring-blue-500/15"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="contact-email" className="block text-xs font-bold text-slate-700">
            Email Anda <span className="text-rose-500">*</span>
          </label>
          <input
            id="contact-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@email.com"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:border-[#1557a0] focus:bg-white focus:outline-none focus:ring-3 focus:ring-blue-500/15"
          />
        </div>
      </div>

      {topik !== 'umum' && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="contact-kost" className="block text-xs font-bold text-slate-700">
              Nama Kost
            </label>
            <input
              id="contact-kost"
              type="text"
              value={namaKost}
              onChange={(e) => setNamaKost(e.target.value)}
              placeholder="Mis. Kost Wiona / Kost Pelangi"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:border-[#1557a0] focus:bg-white focus:outline-none focus:ring-3 focus:ring-blue-500/15"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="contact-coords" className="block text-xs font-bold text-slate-700">
              Koordinat Google Maps <span className="font-normal text-slate-400">(Opsional)</span>
            </label>
            <input
              id="contact-coords"
              type="text"
              value={koordinat}
              onChange={(e) => setKoordinat(e.target.value)}
              placeholder="-3.007124, 104.775676"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 font-mono text-xs text-slate-900 placeholder:text-slate-400 transition-all focus:border-[#1557a0] focus:bg-white focus:outline-none focus:ring-3 focus:ring-blue-500/15"
            />
          </div>
        </div>
      )}

      <div className="space-y-1.5">
        <label htmlFor="contact-pesan" className="block text-xs font-bold text-slate-700">
          Detail Pesan / Pembaruan <span className="text-rose-500">*</span>
        </label>
        <textarea
          id="contact-pesan"
          required
          rows={4}
          value={pesan}
          onChange={(e) => setPesan(e.target.value)}
          placeholder="Tuliskan detail harga terbaru, jumlah kamar, alamat, atau masukan Anda..."
          className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:border-[#1557a0] focus:bg-white focus:outline-none focus:ring-3 focus:ring-blue-500/15"
        />
      </div>

      <div className="flex flex-col items-start justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
        <p className="text-[11px] text-slate-400">
          Pesan akan diteruskan ke <strong className="text-slate-600">mhmmadaarifin27@gmail.com</strong>
        </p>
        <button
          type="submit"
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0e3a6e] to-[#1557a0] px-6 py-3 text-sm font-semibold text-white shadow-md shadow-blue-900/15 transition-all hover:brightness-110 active:scale-[0.99] sm:w-auto"
        >
          <Send className="h-4 w-4" />
          Kirim Pesan
        </button>
      </div>
    </form>
  );
}
