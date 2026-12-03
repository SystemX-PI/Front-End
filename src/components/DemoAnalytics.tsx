import { useMemo, useState } from "react";
import { Activity, ArrowUpRight, Building2, CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import "../demo-analytics.css";

const companyValues = [28, 33, 39, 46, 52, 61, 69, 78, 89, 101, 114, 128];
const subscriptionValues = [9, 11, 14, 17, 21, 26, 31, 37, 44, 51, 60, 69];
const whatsappValues = [310, 365, 402, 448, 512, 560, 608, 675, 720, 788, 842, 910];
const emailValues = [184, 216, 245, 280, 322, 355, 390, 425, 462, 503, 548, 590];
const number = new Intl.NumberFormat("pt-BR");
type MonthData = { key: string; year: number; month: number; label: string; companies: number; subscriptions: number; whatsapp: number; email: number };
type ChartDatum = Omit<MonthData, "key" | "year" | "month"> & { key: string };

function getMonths(): MonthData[] {
  const now = new Date();
  return Array.from({ length: 12 }, (_, i) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
    const year = date.getFullYear();
    const month = date.getMonth();
    return {
      key: `${year}-${String(month + 1).padStart(2, "0")}`,
      year,
      month,
      label: date.toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""),
      companies: companyValues[i],
      subscriptions: subscriptionValues[i],
      whatsapp: whatsappValues[i],
      email: emailValues[i],
    };
  });
}

function Growth({ data }: { data: ChartDatum[] }) {
  const n = data.length, x = (i: number) => n === 1 ? 371 : 44 + i * 646 / (n - 1), y = (v: number) => 218 - v / 150 * 182;
  const path = (key: "companies" | "subscriptions") => data.map((d, i) => `${i ? "L" : "M"}${x(i)},${y(d[key])}`).join(" ");
  const line = path("companies");
  return <svg className="demo-svg" viewBox="0 0 710 260" role="img" aria-label={n === 1 ? "Valores fictícios de empresas e assinaturas para o único ano selecionado; tendência em linha requer mais de um ano" : "Crescimento fictício de empresas e assinaturas"}>
    <defs><linearGradient id="demo-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#7162ef" stopOpacity=".22"/><stop offset="1" stopColor="#7162ef" stopOpacity="0"/></linearGradient></defs>
    {[0, 1, 2, 3].map(i => <g key={i}><line className="demo-gridline" x1="44" x2="698" y1={36 + i * 60} y2={36 + i * 60}/><text className="demo-axis" x="35" y={40 + i * 60} textAnchor="end">{150 - i * 50}</text></g>)}
    <path d={`${line} L ${x(n - 1)} 218 L ${x(0)} 218 Z`} fill="url(#demo-area)"/><path d={line} className="demo-series violet-line"/><path d={path("subscriptions")} className="demo-series teal-line"/>
    {data.map((d, i) => <g key={d.key}><circle className="demo-dot" cx={x(i)} cy={y(d.companies)} r="3.5"><title>{d.label}: {d.companies} empresas fictícias</title></circle><circle className="demo-dot demo-subscription-dot" cx={x(i)} cy={y(d.subscriptions)} r="3.5"><title>{d.label}: {d.subscriptions} assinaturas fictícias</title></circle></g>)}
    {data.map((d, i) => <text className="demo-month" key={d.key} x={x(i)} y="246" textAnchor="middle">{d.label}</text>)}
  </svg>;
}

function Channels({ data }: { data: ChartDatum[] }) {
  const n = data.length, group = 540 / n, width = Math.min(18, group * .28), bottom = 185, height = 155;
  const largestValue = Math.max(1, ...data.flatMap(d => [d.whatsapp, d.email]));
  const scaleMax = Math.ceil(largestValue / 1000) * 1000;
  return <svg className="demo-svg" viewBox="0 0 620 225" role="img" aria-label="Volume de mensagens fictícias por canal">
    {[0, 1, 2, 3].map(i => { const y = 30 + i * height / 3, tick = Math.round(scaleMax * (1 - i / 3)); return <g key={i}><line className="demo-gridline" x1="40" x2="580" y1={y} y2={y}/><text className="demo-axis" x="32" y={y + 4} textAnchor="end">{number.format(tick)}</text></g>; })}
    {data.map((d, i) => { const center = 40 + i * group + group / 2, h1 = d.whatsapp / scaleMax * height, h2 = d.email / scaleMax * height; return <g key={d.key}><rect className="demo-bar violet-bar" x={center - width - 2} y={bottom - h1} width={width} height={h1} rx="4"><title>{d.label}: {number.format(d.whatsapp)} mensagens fictícias no WhatsApp</title></rect><rect className="demo-bar mint-bar" x={center + 2} y={bottom - h2} width={width} height={h2} rx="4"><title>{d.label}: {number.format(d.email)} mensagens fictícias por e-mail</title></rect><text className="demo-month" x={center} y="210" textAnchor="middle">{d.label}</text></g>; })}
  </svg>;
}

function Distribution({ total }: { total: number }) {
  const r = 62, circ = 2 * Math.PI * r; let offset = 0;
  const parts = [{ label: "Ativas", value: 72, color: "#7162ef" }, { label: "Em teste", value: 18, color: "#39b5a2" }, { label: "Suspensas", value: 10, color: "#f0b44d" }];
  return <div className="demo-donut-layout"><svg className="demo-donut" viewBox="0 0 180 180" role="img" aria-label={`Distribuição fictícia de ${number.format(total)} empresas: 72 por cento ativas, 18 em teste e 10 suspensas`}>
    <circle className="demo-track" cx="90" cy="90" r={r}/>{parts.map(part => { const len = circ * part.value / 100, start = offset; offset += len; return <circle key={part.label} cx="90" cy="90" r={r} fill="none" stroke={part.color} strokeWidth="18" strokeDasharray={`${len} ${circ - len}`} strokeDashoffset={-start} transform="rotate(-90 90 90)"><title>{part.label}: {part.value}% fictício</title></circle>; })}
    <text className="demo-total" x="90" y="87" textAnchor="middle">{number.format(total)}</text><text className="demo-center" x="90" y="108" textAnchor="middle">empresas fictícias</text>
  </svg><ul className="demo-status-legend">{parts.map(part => <li key={part.label}><i style={{ background: part.color }}/><span>{part.label}</span><strong>{part.value}%</strong></li>)}</ul></div>;
}

export default function DemoAnalytics() {
  const months = useMemo(getMonths, []);
  const [aggregation, setAggregation] = useState<"month" | "quarter" | "semester" | "year">("month");
  const [selectedKeys, setSelectedKeys] = useState<string[]>(() => getMonths().slice(-6).map(m => m.key));
  const [calendarYear, setCalendarYear] = useState(new Date().getFullYear());
  const [calendarOpen, setCalendarOpen] = useState(false);
  const selectedMonths = months.filter(m => selectedKeys.includes(m.key));
  const periodLabel = { month: "mensal", quarter: "trimestral", semester: "semestral", year: "anual" }[aggregation];
  const getGroupKey = (m: MonthData) => aggregation === "quarter"
    ? `${m.year}-Q${Math.floor(m.month / 3) + 1}`
    : aggregation === "semester" ? `${m.year}-S${Math.floor(m.month / 6) + 1}`
    : aggregation === "year" ? `${m.year}` : m.key;
  const chartData: ChartDatum[] = aggregation === "month"
    ? selectedMonths.map(({ key, label, companies, subscriptions, whatsapp, email }) => ({ key, label, companies, subscriptions, whatsapp, email }))
    : Array.from(new Set(selectedMonths.map(getGroupKey))).map(key => {
      const group = selectedMonths.filter(m => getGroupKey(m) === key);
      const latest = group[group.length - 1];
      const suffix = aggregation === "quarter" ? `${Number(key.slice(-1))}º tri` : aggregation === "semester" ? `${Number(key.slice(-1))}º sem` : "";
      return { key, label: `${suffix}${suffix ? " " : ""}${latest.year}`, companies: latest.companies, subscriptions: latest.subscriptions, whatsapp: group.reduce((sum, m) => sum + m.whatsapp, 0), email: group.reduce((sum, m) => sum + m.email, 0) };
    });
  const messageCount = selectedMonths.reduce((sum, m) => sum + m.whatsapp + m.email, 0);
  const latest = selectedMonths[selectedMonths.length - 1];
  const yearMonths = months.filter(m => m.year === calendarYear);
  const years = [...new Set(months.map(m => m.year))];
  const toggleMonth = (key: string) => setSelectedKeys(current => current.includes(key) ? (current.length > 1 ? current.filter(k => k !== key) : current) : [...current, key].sort());

  return <section className="demo-analytics" aria-labelledby="demo-analytics-title">
    <header className="demo-header"><div><span className="demo-eyebrow"><Activity size={14}/> DADOS DE DEMONSTRAÇÃO</span><h2 id="demo-analytics-title">Indicadores da plataforma</h2><p>Uma visão ilustrativa da carteira e da atividade dos canais.</p></div>
      <div className="demo-controls">
        <div className="demo-period" role="group" aria-label="Agrupamento dos gráficos">{([{ value: "month", label: "Mensal" }, { value: "quarter", label: "Trimestral" }, { value: "semester", label: "Semestral" }, { value: "year", label: "Anual" }] as const).map(option => <button type="button" key={option.value} aria-pressed={aggregation === option.value} className={aggregation === option.value ? "selected" : ""} onClick={() => setAggregation(option.value)}>{option.label}</button>)}</div>
        <div className="demo-calendar-wrap">
          <button type="button" className="demo-calendar-trigger" aria-expanded={calendarOpen} aria-controls="demo-month-picker" onClick={() => setCalendarOpen(open => !open)}><CalendarDays size={15}/><span>Meses ({selectedKeys.length})</span></button>
          {calendarOpen && <div className="demo-month-menu" id="demo-month-picker" aria-label="Selecionar meses para os gráficos">
            <div className="demo-year-header"><button type="button" aria-label="Ano anterior" disabled={calendarYear <= years[0]} onClick={() => setCalendarYear(year => year - 1)}><ChevronLeft size={16}/></button><strong>{calendarYear}</strong><button type="button" aria-label="Próximo ano" disabled={calendarYear >= years[years.length - 1]} onClick={() => setCalendarYear(year => year + 1)}><ChevronRight size={16}/></button></div>
            <div className="demo-month-grid">{Array.from({ length: 12 }, (_, month) => { const record = yearMonths.find(m => m.month === month); const selected = !!record && selectedKeys.includes(record.key); const label = new Date(calendarYear, month, 1).toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""); return <button type="button" key={month} disabled={!record} aria-pressed={selected} className={selected ? "selected" : ""} onClick={() => record && toggleMonth(record.key)}>{label}</button>; })}</div>
            <div className="demo-calendar-footer"><span>{selectedKeys.length} {selectedKeys.length === 1 ? "mês selecionado" : "meses selecionados"}</span><button type="button" onClick={() => { setSelectedKeys(yearMonths.map(m => m.key)); }}>Selecionar ano</button></div>
          </div>}
        </div>
      </div>
    </header>
    <div className="demo-notice"><span className="demo-info">i</span><p>Todos os gráficos e indicadores abaixo usam dados fictícios para demonstração. Não representam registros reais das empresas.</p></div>
    <div className="demo-kpis"><article><span>Empresas cadastradas</span><strong>{number.format(latest?.companies ?? 0)}</strong><small><ArrowUpRight size={14}/> crescimento ilustrativo</small></article><article><span>Conversão simulada</span><strong>53,9%</strong><small>proporção fictícia de assinaturas</small></article><article><span>Mensagens no período</span><strong>{number.format(messageCount)}</strong><small>volume fictício dos meses selecionados</small></article></div>
    <div className="demo-chart-grid">
      <article className="demo-card demo-growth-card"><div className="demo-card-heading"><div><h3>Crescimento da carteira</h3><p>Empresas e assinaturas — visão {periodLabel}</p></div><span className="demo-icon"><Building2 size={18}/></span></div><div className="demo-legend"><span><i className="legend-violet"/>Empresas</span><span><i className="legend-teal"/>Assinaturas</span></div><Growth data={chartData}/></article>
      <article className="demo-card"><div className="demo-card-heading"><div><h3>Atividade dos canais</h3><p>Mensagens fictícias — visão {periodLabel}</p></div><span className="demo-icon teal-icon"><Activity size={18}/></span></div><div className="demo-legend"><span><i className="legend-violet"/>WhatsApp</span><span><i className="legend-mint"/>E-mail</span></div><Channels data={chartData}/></article>
      <article className="demo-card"><div className="demo-card-heading"><div><h3>Situação das contas</h3><p>Distribuição ilustrativa do último mês escolhido</p></div><span className="demo-icon amber-icon"><Building2 size={18}/></span></div><Distribution total={latest?.companies ?? 0}/></article>
    </div>
  </section>;
}
