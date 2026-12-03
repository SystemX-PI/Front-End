import { Activity, PieChart, Users } from "lucide-react";
import type { OperationEvent } from "../services/backend";
import "../demo-analytics.css";

const number = new Intl.NumberFormat("pt-BR");
const pieColors = ["#7162ef", "#39b5a2", "#f0b44d", "#ed7185", "#5b9bea", "#94a3b8"];

function Pie({ events }: { events: OperationEvent[] }) {
  const grouped = new Map<string, number>();
  events.forEach((event) => {
    const label = event.acao?.trim() || "Ação não informada";
    grouped.set(label, (grouped.get(label) ?? 0) + 1);
  });
  const sorted = [...grouped.entries()].sort((a, b) => b[1] - a[1]);
  const top = sorted.slice(0, 5);
  const remaining = sorted.slice(5).reduce((sum, [, value]) => sum + value, 0);
  const parts = remaining ? [...top, ["Outras ações", remaining] as [string, number]] : top;
  const total = parts.reduce((sum, [, value]) => sum + value, 0);
  let angle = -Math.PI / 2;
  const slices = parts.map(([label, value], index) => {
    const start = angle;
    angle += value / total * Math.PI * 2;
    const end = angle;
    const point = (r: number, a: number) => [90 + Math.cos(a) * r, 90 + Math.sin(a) * r];
    const [x1, y1] = point(70, start);
    const [x2, y2] = point(70, end);
    const large = end - start > Math.PI ? 1 : 0;
    return {
      label,
      value,
      color: pieColors[index % pieColors.length],
      path: `M 90 90 L ${x1} ${y1} A 70 70 0 ${large} 1 ${x2} ${y2} Z`,
    };
  });

  return <article className="demo-card audit-pie-card">
    <div className="demo-card-heading"><div><h2>Distribuição por ação</h2><p>Proporção das ações no mesmo período e filtros</p></div><span className="demo-icon teal-icon"><PieChart size={18} aria-hidden="true" /></span></div>
    <div className="audit-pie-layout">
      <svg className="audit-pie-svg" viewBox="0 0 180 180" role="img" aria-label={`Distribuição das ${number.format(total)} ações de auditoria por tipo`}>
        {slices.map((slice) => <path key={slice.label} d={slice.path} fill={slice.color} stroke="var(--da-card)" strokeWidth="2"><title>{slice.label}: {number.format(slice.value)} ({(slice.value / total * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%)</title></path>)}
      </svg>
      <ul className="audit-pie-legend">{slices.map((slice) => <li key={slice.label}><i style={{ background: slice.color }} /><span title={slice.label}>{slice.label}</span><strong>{number.format(slice.value)}</strong></li>)}</ul>
    </div>
    <p className="audit-chart-note">Distribuição calculada com os mesmos {number.format(events.length)} registros do gráfico mensal.</p>
  </article>;
}

function getMonths(events: OperationEvent[]) {
  const dated = events.flatMap((event) => {
    const date = new Date(event.data);
    return Number.isNaN(date.getTime()) ? [] : [{ event, date }];
  });
  if (!dated.length) return [];

  const latest = dated.reduce((value, item) => item.date > value ? item.date : value, dated[0].date);
  const end = new Date(latest.getFullYear(), latest.getMonth(), 1);
  const months = Array.from({ length: 12 }, (_, index) => {
    const date = new Date(end.getFullYear(), end.getMonth() - 11 + index, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const entries = dated.filter(({ date: eventDate }) =>
      eventDate.getFullYear() === date.getFullYear() && eventDate.getMonth() === date.getMonth(),
    );
    const operators = new Set(entries.map(({ event }) => event.usuarioNome?.trim()).filter(Boolean));
    return {
      key,
      label: date.toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""),
      actions: entries.length,
      operators: operators.size,
    };
  });
  return months;
}

export default function AuditGrowthChart({ events, total }: { events: OperationEvent[]; total: number }) {
  const data = getMonths(events);
  if (!data.length) return null;

  const max = Math.max(1, ...data.map((item) => item.actions));
  const scale = Math.ceil(max / 4) * 4 || 4;
  const x = (index: number) => 44 + index * 646 / (data.length - 1);
  const y = (value: number) => 218 - value / scale * 182;
  const line = (key: "actions" | "operators") => data.map((item, index) =>
    `${index ? "L" : "M"}${x(index)},${y(item[key])}`,
  ).join(" ");
  const actionLine = line("actions");

  return <section className="demo-analytics audit-analytics" aria-labelledby="audit-chart-title">
    <article className="demo-card audit-growth-card">
      <div className="demo-card-heading">
        <div><h2 id="audit-chart-title">Atividade da auditoria</h2><p>Ações e responsáveis distintos — últimos 12 meses</p></div>
        <span className="demo-icon"><Activity size={18} aria-hidden="true" /></span>
      </div>
      <div className="demo-legend" aria-label="Legenda do gráfico">
        <span><i className="legend-violet" />Ações registradas</span>
        <span><i className="legend-teal" /><Users size={13} aria-hidden="true" />Responsáveis distintos</span>
      </div>
      <svg className="demo-svg audit-growth-svg" viewBox="0 0 710 260" role="img" aria-label="Gráfico mensal de ações de auditoria e responsáveis distintos">
        <defs><linearGradient id="audit-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#7162ef" stopOpacity=".22" /><stop offset="1" stopColor="#7162ef" stopOpacity="0" /></linearGradient></defs>
        {[0, 1, 2, 3, 4].map((index) => {
          const value = Math.round(scale * (1 - index / 4));
          const yPosition = 36 + index * 45.5;
          return <g key={index}><line className="demo-gridline" x1="44" x2="698" y1={yPosition} y2={yPosition} /><text className="demo-axis" x="35" y={yPosition + 4} textAnchor="end">{number.format(value)}</text></g>;
        })}
        <path d={`${actionLine} L ${x(data.length - 1)} 218 L ${x(0)} 218 Z`} fill="url(#audit-area)" />
        <path d={actionLine} className="demo-series violet-line" />
        <path d={line("operators")} className="demo-series teal-line" />
        {data.map((item, index) => <g key={item.key}>
          <circle className="demo-dot" cx={x(index)} cy={y(item.actions)} r="3.5"><title>{item.key}: {number.format(item.actions)} ações</title></circle>
          <circle className="demo-dot demo-subscription-dot" cx={x(index)} cy={y(item.operators)} r="3.5"><title>{item.key}: {number.format(item.operators)} responsáveis distintos</title></circle>
          <text className="demo-month" x={x(index)} y="246" textAnchor="middle">{item.label}</text>
        </g>)}
      </svg>
      <p className="audit-chart-note">Dados reais dos {number.format(events.length)} registros mais recentes{total > events.length ? ` entre ${number.format(total)} encontrados` : ""}, conforme os filtros da auditoria.</p>
    </article>
    <Pie events={events} />
  </section>;
}
