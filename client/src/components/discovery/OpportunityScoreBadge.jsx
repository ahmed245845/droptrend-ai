export default function OpportunityScoreBadge({ score, size = 'md' }) {
  const numericScore = parseFloat(score) || 0;

  let colorClasses = 'bg-[#F1F5F9] text-[#475569] border-[#DCE5EF]';
  let dotColor = 'bg-[#64748B]';
  let grade = 'C';

  if (numericScore >= 85) {
    colorClasses = 'bg-[#EAF7EF] text-[#24966B] border-[#BBE2CB]';
    dotColor = 'bg-[#24966B]';
    grade = 'A+';
  } else if (numericScore >= 75) {
    colorClasses = 'bg-[#EAF2FF] text-[#3975D7] border-[#C5DAF9]';
    dotColor = 'bg-[#3975D7]';
    grade = 'A';
  } else if (numericScore >= 60) {
    colorClasses = 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]';
    dotColor = 'bg-[#F59E0B]';
    grade = 'B';
  } else {
    colorClasses = 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]';
    dotColor = 'bg-[#DC2626]';
    grade = 'D';
  }

  const sizeClasses =
    size === 'lg'
      ? 'px-3.5 py-1.5 text-sm font-bold'
      : 'px-2.5 py-1 text-xs font-bold';

  return (
    <span
      title={`Opportunity Score: ${numericScore} / 100 (Grade ${grade})`}
      className={`inline-flex items-center gap-1.5 rounded-full border tabular-nums whitespace-nowrap shadow-[0_1px_1px_rgba(23,32,51,0.04)] ${sizeClasses} ${colorClasses}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} aria-hidden="true" />
      <span>{numericScore}</span>
      <span className="text-[11px] font-semibold opacity-80">{grade}</span>
    </span>
  );
}
