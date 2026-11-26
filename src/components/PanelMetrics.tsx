import { ArrowUpRight, type LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";

export type PanelMetric = {
  label: string;
  value: number;
  icon: LucideIcon;
  tone?: "blue" | "green" | "amber" | "slate";
  href?: string;
};

const number = new Intl.NumberFormat("pt-BR");

export default function PanelMetrics({ items }: { items: PanelMetric[] }) {
  return <div className="panel-metrics">
    {items.map(({ label, value, icon: Icon, tone = "blue", href }) => (
      <article className={`panel-stat panel-stat-${tone}`} key={label}>
        <div className="panel-stat-top">
          <span className="panel-stat-icon" aria-hidden="true"><Icon size={19} strokeWidth={1.8} /></span>
          {href && <Link className="panel-stat-link" to={href} aria-label={label} title={label}><ArrowUpRight size={17} aria-hidden="true" /></Link>}
        </div>
        <span className="panel-stat-label">{label}</span>
        <strong>{Number.isFinite(value) ? number.format(value) : "—"}</strong>
      </article>
    ))}
  </div>;
}
