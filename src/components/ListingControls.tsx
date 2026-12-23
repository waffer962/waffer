'use client';

import { useState } from 'react';
import { jod, type ListingTools, type Pricing } from '@/lib/listing';

const action = 'px-3 py-1.5 rounded-xl font-bold text-xs bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 cursor-pointer';

export function Reduction({ enabled, floor, price, change }: {
  enabled: boolean; floor: string; price: number; change: (enabled: boolean, floor: string) => void;
}) {
  return <div className="space-y-2">
    <label className="flex items-center gap-2 text-slate-700 font-bold">
      <input type="checkbox" checked={enabled} className="accent-emerald-600"
        onChange={e => change(e.target.checked, floor)} />
      تخفيض السعر تلقائيًا
    </label>
    {enabled && <label className="block text-slate-700 font-bold">
      الحد الأدنى لسعر الوحدة (د.أ)
      <input type="number" min="0.001" max={price} step="0.001" required value={floor}
        onChange={e => change(true, e.target.value)}
        className="w-full mt-1 bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 focus:outline-none focus:border-emerald-600" />
    </label>}
  </div>;
}

export function ListingControls({ id, price, pricing, update }: {
  id: string; price: number; pricing: Pricing; update: ListingTools['update'];
}) {
  const [enabled, setEnabled] = useState(pricing.enabled);
  const [floor, setFloor] = useState(pricing.floor ? jod(pricing.floor / 1000) : '');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const { version, notice, donated, closed } = pricing;
  async function apply(op: 'settings' | 'accept' | 'reject', route?: string) {
    if (busy) return;
    setBusy(true);
    try {
      await update(op, { id, version, enabled, floor, notice: notice?.notification_id, route });
      setMessage('تم حفظ التغيير');
    } catch { setMessage('تعذّر الحفظ. راجع الكمية والسعر وحالة العرض.'); }
    finally { setBusy(false); }
  }
  if (donated) return <p className="text-emerald-700 font-bold">خُصّصت {donated} وحدة للتبرع</p>;
  return <div className="space-y-2">
    {!closed && <form onSubmit={e => { e.preventDefault(); void apply('settings'); }} className="space-y-2">
      <Reduction enabled={enabled} floor={floor} price={price}
        change={(on, value) => { setEnabled(on); setFloor(value); setMessage(''); }} />
      {(enabled !== pricing.enabled || (enabled && Math.round(Number(floor) * 1000) !== pricing.floor)) &&
        <button disabled={busy} className={action}>حفظ إعدادات التخفيض</button>}
    </form>}
    {notice && <div className="space-y-2 p-3 bg-emerald-50 rounded-xl border border-emerald-200">
      <p className="font-bold text-emerald-900">اقتراح التبرع بالمتبقي ({notice.remaining} وحدة)</p>
      <p>تحقق من توفر الجهة وملاءمة النقل والتبريد. عند الموافقة يتوقف البيع وتبقى الحجوزات المؤكدة محفوظة.</p>
      {notice.routes.map(r => <button key={r.route_id} disabled={busy} className={action}
        onClick={() => { if (confirm('تأكيد التحقق من المسار وتخصيص المتبقي للتبرع؟')) void apply('accept', r.route_id); }}>
        موافقة · {r.kind === 'fridge' ? 'ثلاجة الخير' : 'تبرع مباشر'} {r.route_id} قبل{' '}
        {new Date(r.latest_start * 1000).toLocaleString('ar-JO', { timeZone: 'Asia/Amman' })}
      </button>)}
      <button className="font-bold text-red-600 px-3 py-1.5 cursor-pointer" disabled={busy}
        onClick={() => void apply('reject')}>رفض</button>
    </div>}
    {message && <p role="status">{message}</p>}
  </div>;
}
