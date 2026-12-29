export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6">
      {Icon && (
        <div className="w-14 h-14 rounded-3xl bg-[#F5F3FF] border border-[#DDD6FE]/70 text-[#7C3AED] flex items-center justify-center mb-4 shadow-sm">
          <Icon className="w-6 h-6" strokeWidth={1.8} />
        </div>
      )}
      <h3 className="text-base font-bold text-[#171717]">{title}</h3>
      {description && (
        <p className="text-sm text-[#64748B] mt-1.5 max-w-sm leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
