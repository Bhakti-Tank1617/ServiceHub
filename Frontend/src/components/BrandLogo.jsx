import { Wrench } from 'lucide-react';

export default function BrandLogo({ dark = false, compact = false }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${
          dark
            ? 'bg-white/15 backdrop-blur-md border border-white/20 text-white'
            : 'bg-gradient-to-br from-[#171717] to-[#2e1065] text-white'
        }`}
      >
        <Wrench className="w-4 h-4 text-[#C4B5FD]" strokeWidth={2.2} />
      </div>
      {!compact && (
        <span
          className={`text-[17px] font-bold tracking-tight ${
            dark ? 'text-white' : 'text-[#171717]'
          }`}
        >
          Service<span className={dark ? 'text-[#C4B5FD]' : 'text-[#7C3AED]'}>Hub</span>
        </span>
      )}
    </div>
  );
}
