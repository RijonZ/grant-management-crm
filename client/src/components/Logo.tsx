/** Filiz që rritet nga një monedhë. */
export const Logo = ({ className = "" }: { className?: string }) => (
  <span className={`flex items-center gap-2.5 text-lg font-extrabold tracking-[-0.03em] whitespace-nowrap ${className}`}>
    <svg aria-hidden width="36" height="36" viewBox="0 0 40 40"><rect width="40" height="40" rx="12" fill="#17624a" /><path d="M20 28V16" stroke="#c9f268" strokeWidth="3" strokeLinecap="round" /><path d="M20 21c-7 .5-10-3-10.500-8 6.500-.5 10 2.500 10.500 8Z" fill="#c9f268" /><path d="M20 17c6.500 0 9.500-3 10-8-6.500-.5-10 2.500-10 8Z" fill="#8fd46a" /><ellipse cx="20" cy="30" rx="9" ry="3.200" fill="#ffd062" /></svg>
    Grant CRM
  </span>
);
