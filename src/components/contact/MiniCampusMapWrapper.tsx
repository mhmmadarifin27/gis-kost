'use client';

import dynamic from 'next/dynamic';

const MiniCampusMap = dynamic(() => import('./MiniCampusMap'), {
  ssr: false,
  loading: () => (
    <div className="flex h-56 w-full items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 text-xs text-slate-500">
      Memuat peta wilayah Palembang...
    </div>
  ),
});

export default function MiniCampusMapWrapper() {
  return <MiniCampusMap />;
}
