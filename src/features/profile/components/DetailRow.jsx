export function DetailRow({ label, value, mono }) {
  return (
    <div className="flex justify-between gap-4 border-b border-border py-3 last:border-0">
      <span className="flex-none text-[12px] lg:text-[14px] md:text-[14px] text-text-3">{label}</span>
      <span className={`text-right text-[12px] lg:text-[14px] md:text-[14px] font-semibold ${mono ? "mono" : ""}`}>{value}</span>
    </div>
  );
}
