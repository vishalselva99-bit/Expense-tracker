import type { ReactNode } from "react";

export function SummaryCard({
  label,
  value,
  icon,
  accent,
  caption,
}: {
  label: string;
  value: string;
  icon: ReactNode;
  accent: "green" | "peach" | "lavender";
  caption: string;
}) {
  const accents = {
    green: "bg-[#eaf4ed] text-[#408467]",
    peach: "bg-[#fbf0e8] text-[#bf8154]",
    lavender: "bg-[#f0eef9] text-[#8177ae]",
  };

  return (
    <div className="rounded-xl border border-[#edf0ed] bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-[12px] font-medium text-[#7d8983]">{label}</p>
        <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${accents[accent]}`}>
          {icon}
        </div>
      </div>
      <p className="mt-4 text-[24px] font-semibold tracking-[-0.9px] text-[#25312b]">{value}</p>
      <p className="mt-1.5 text-[11px] text-[#99a29d]">{caption}</p>
    </div>
  );
}
