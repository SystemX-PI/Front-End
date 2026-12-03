import { useCallback, useState, type FormEvent, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { Activity, ArrowLeft, ArrowRight, Bell, Building2, CheckCircle2, CreditCard, Mail,
  MessageCircle, Plus, Search, Users, Wallet } from "lucide-react";
import PanelMetrics from "../components/PanelMetrics";
import DemoAnalytics from "../components/DemoAnalytics";
import AdminShell from "../components/AdminShell";
import ConfirmDialog from "../components/ConfirmDialog";
import { EmptyState, ErrorState, Pagination, Skeleton } from "../components/DataUi";
import { useResource } from "../hooks/useResource";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { apiRequest, type PageResponse } from "../services/backend";
import { formatDate, readable } from "../services/format";
import { platformRequest, type Client, type SubscriptionInfo } from "../services/platform";
import Audit from "./Audit";

type Summary = { total: number; active: number; subscribed: number; pending: number; instances: number; mailboxes: number; members: number };
type Settings = { api: string; database: boolean; evolution: string; stripeConfigured: boolean; simulationEnabled: boolean };
type Event = { type: string; processedAt: string };
type Details = {
  id: number; name: string; email: string | null; createdAt: string; trialEndsAt: string; paidUntil: string | null;
  active: boolean; suspended: boolean; subscription: SubscriptionInfo;
  members: { id: number; name: string; email: string; role: string; active: boolean }[];
  simulationOrders: { paymentMethod: string; status: string; amountCents: number; createdAt: string }[];
};
const getSettings = (signal: AbortSignal) => apiRequest<Settings>("/api/platform/clients/settings", { signal });
const getSummary = (signal: AbortSignal) => apiRequest<Summary>("/api/platform/clients/summary", { signal });
const getEvents = (signal: AbortSignal) => apiRequest<Event[]>("/api/platform/clients/billing-events", { signal });
const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

function Result<T>({ resource, children }: { resource: ReturnType<typeof useResource<T>>; children: (data: T) => ReactNode }) {
  if (resource.loading) return <Skeleton />;
  if (resource.error) return <ErrorState message={resource.error} retry={resource.refresh} />;
  return resource.data == null ? null : children(resource.data);
}

export function PlatformOverview() {
  const summary = useResource(getSummary);
  return <AdminShell title="Visão geral" subtitle="Acompanhe as empresas e a utilização da plataforma.">
    <Result resource={summary}>{data => <>
      <PanelMetrics items={[
        { label: "Empresas clientes", value: data.total, icon: Building2, href: "/admin/empresas" },
        { label: "Empresas ativas", value: data.active, icon: CheckCircle2, tone: "green" },
        { label: "Assinaturas ativas", value: data.subscribed, icon: CreditCard, href: "/admin/assinaturas" },
        { label: "Cobranças a acompanhar", value: data.pending, icon: Wallet, tone: "amber", href: "/admin/assinaturas" },
      ]} />
      <div className="panel-dashboard-grid">
        <section className="panel data-panel panel-portfolio">
          <div className="panel-section-title"><div><h2>Situação da carteira</h2><p>Acesso das empresas cadastradas.</p></div><Building2 size={22} aria-hidden="true"/></div>
          <strong className="panel-portfolio-total">{data.total.toLocaleString("pt-BR")}</strong>
          <progress max={Math.max(data.total, 1)} value={data.active} aria-label="Empresas ativas na carteira" />
          <ul className="panel-portfolio-legend">
            <li><span className="panel-legend-dot" /><span>Ativas</span><strong>{data.active}</strong></li>
            <li><span className="panel-legend-dot is-muted" /><span>Inativas</span><strong>{data.total - data.active}</strong></li>
          </ul>
          <Link className="panel-action-link" to="/admin/empresas">Acompanhar empresas <ArrowRight size={16} aria-hidden="true"/></Link>
        </section>
        <section className="panel data-panel panel-alerts">
          <div className="panel-section-title"><div><h2>Alertas da plataforma</h2><p>Acesso, cobrança e integrações.</p></div><Bell size={20} aria-hidden="true"/></div>
          <ul className="panel-detail-list">
            <li><Wallet size={18} aria-hidden="true"/><span><strong>Cobrança</strong><small>{data.pending ? `${data.pending} empresas com cobrança a acompanhar.` : "Nenhum checkout ou cobrança pendente identificado."}</small></span><Link to="/admin/assinaturas" aria-label="Ver assinaturas"><ArrowRight size={17} aria-hidden="true"/></Link></li>
            <li><Building2 size={18} aria-hidden="true"/><span><strong>Acesso</strong><small>{data.total - data.active} empresas sem acesso ativo.</small></span><Link to="/admin/empresas" aria-label="Ver empresas"><ArrowRight size={17} aria-hidden="true"/></Link></li>
            <li><Activity size={18} aria-hidden="true"/><span><strong>Integrações</strong><small>Consulte a saúde dos serviços.</small></span><Link to="/admin/configuracoes" aria-label="Ver saúde das integrações"><ArrowRight size={17} aria-hidden="true"/></Link></li>
          </ul>
        </section>
      </div>
      <section className="panel dashboard-usage">
        <div className="panel-section-title"><div><h2>Uso da plataforma</h2><p>Canais e acessos cadastrados nas empresas.</p></div></div>
        <div className="panel-usage-grid">
          {[{ label: "WhatsApps cadastrados", value: data.instances, icon: MessageCircle }, { label: "Gmails cadastrados", value: data.mailboxes, icon: Mail }, { label: "Membros de equipes", value: data.members, icon: Users }].map(({label, value, icon: Icon}) => <article key={label}><Icon size={19} aria-hidden="true"/><span>{label}</span><strong>{value}</strong></article>)}
        </div>
      </section>
    </>}</Result>
    <DemoAnalytics />
  </AdminShell>;
}

const directoryCopy = {
  companies: { title: "Empresas clientes", description: "Consulte, cadastre e acompanhe as contas da plataforma." },
  billing: { title: "Planos e assinaturas", description: "Consulte o estado das assinaturas e os eventos recebidos." },
  support: { title: "Suporte", description: "Consulte o contexto da empresa e dos acessos para atendimento." },
};

function accountStatus(client: Client) {
  if (client.suspended) return { text: "Suspensa", tone: "red" };
  if (client.professional && client.paidUntil && Date.parse(client.paidUntil) > Date.now()) return { text: "Assinatura ativa", tone: "green" };
  return Date.parse(client.trialEndsAt) > Date.now() ? { text: "Em teste", tone: "blue" } : { text: "Sem acesso ativo", tone: "amber" };
}

export function PlatformCompanies({ mode = "companies" }: { mode?: keyof typeof directoryCopy }) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const query = useDebouncedValue(search);
  const load = useCallback((signal: AbortSignal) => apiRequest<PageResponse<Client>>(
    "/api/platform/clients/page?" + new URLSearchParams({ page: String(page - 1), q: query }), { signal },
  ), [page, query]);
  const companies = useResource(load);
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true); setError(""); setMessage("");
    try {
      await platformRequest("/clients", null, "POST", Object.fromEntries(new FormData(form)));
      setCreateOpen(false); setSearch(""); setPage(1); companies.refresh();
      setMessage("Empresa cadastrada com o período inicial de teste.");
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }

  const { title, description } = directoryCopy[mode];
  return <AdminShell title={title} subtitle={description}>
    <section className="panel data-panel panel-directory">
      <div className="data-panel-heading panel-directory-toolbar">
        <label className="field panel-search">Buscar empresa ou e-mail<span>
          <Search size={17} aria-hidden="true"/><input type="search" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}/>
        </span></label>
        {mode === "companies" && <button type="button" className="button primary" onClick={() => setCreateOpen(!createOpen)} aria-expanded={createOpen}><Plus size={17} aria-hidden="true"/>Nova empresa</button>}
      </div>
      {message && <p role="status">{message}</p>}
      {createOpen && <form className="saas-form" onSubmit={create}>
        <label>Nome da empresa<input name="name" required maxLength={120}/></label>
        <label>E-mail do titular<input name="email" type="email" required maxLength={255}/></label>
        <label>Senha inicial<input name="password" type="password" minLength={6} required autoComplete="new-password"/></label>
        {error && <p role="alert">{error}</p>}
        <button className="button primary" disabled={busy}>{busy ? "Cadastrando…" : "Cadastrar empresa"}</button>
      </form>}
      <Result resource={companies}>{({ items, total }) => items.length ? <>
        <div className="table-scroll">
          <table className="admin-table admin-table-cards panel-company-table">
            <thead><tr><th scope="col">Empresa</th><th scope="col">Situação</th><th scope="col">Equipe e canais</th><th scope="col">Acesso</th></tr></thead>
            <tbody>{items.map(client => {
              const status = accountStatus(client);
              return <tr key={client.id}>
                <td data-label="Empresa"><div className="panel-company-cell"><span className="panel-company-avatar" aria-hidden="true">{client.nome.slice(0,2).toUpperCase()}</span><span><strong>{client.nome}</strong><small>{client.email || "Titular sem e-mail cadastrado"}</small></span></div></td>
                <td data-label="Situação"><span className={`panel-status is-${status.tone}`}>{status.text}</span>{mode === "billing" && client.billingStatus && <small className="panel-cell-note">{readable(client.billingStatus)}</small>}</td>
                <td data-label="Equipe e canais"><span className="panel-cell-note">{client.users} membros · {client.instances} WhatsApp · {client.gmails} Gmail</span></td>
                <td data-label="Acesso"><Link className="panel-action-link" aria-label={`Ver detalhes de ${client.nome}`} to={`/admin/${mode === "support" ? "suporte" : "empresas"}/${client.id}`}>Detalhes <ArrowRight size={15} aria-hidden="true" /></Link></td>
              </tr>;
            })}</tbody>
          </table>
        </div>
        <Pagination page={page} size={20} total={total} onChange={setPage}/>
      </> : <EmptyState title="Nenhuma empresa encontrada" description="Confira a busca ou cadastre uma nova empresa."/>}</Result>
    </section>
    {mode === "billing" && <BillingEvents/>}
  </AdminShell>;
}

function BillingEvents() {
  const events = useResource(getEvents);
  return <section className="panel data-panel"><h2>Eventos recentes do Stripe</h2>
    <Result resource={events}>{items => items.length ? <ul className="panel-detail-list">{items.map((event, i) => <li key={`${event.type}-${event.processedAt}-${i}`}><Activity size={18} aria-hidden="true"/><span><strong>{event.type}</strong><small>{formatDate(event.processedAt)}</small></span></li>)}</ul> :
      <EmptyState title="Nenhum evento recebido" description="Os registros disponíveis são exibidos após o processamento dos webhooks."/>}</Result>
  </section>;
}

export function PlatformCompany({ support = false }: { support?: boolean }) {
  const { id } = useParams();
  const [pending, setPending] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback((signal: AbortSignal) => apiRequest<Details>(`/api/platform/clients/${encodeURIComponent(id || "")}`, { signal }), [id]);
  const company = useResource(load);
  async function toggle(data: Details) {
    setPending(true); setError("");
    try {
      await platformRequest(`/clients/${data.id}/active`, null, "PUT", { active: data.suspended });
      setConfirm(false); company.refresh();
    } catch (e) { setError((e as Error).message); }
    finally { setPending(false); }
  }

  return <AdminShell title={company.data?.name || "Detalhes da empresa"} subtitle={support ? "Consulta de suporte" : "Cadastro, acessos e assinatura"}>
    <Link className="panel-action-link panel-back-link" to={support ? "/admin/suporte" : "/admin/empresas"}><ArrowLeft size={17} aria-hidden="true"/>Voltar à lista de empresas</Link>
    <Result resource={company}>{data => <>
      <div className="panel-dashboard-grid panel-company-details">
        <section className="panel data-panel">
          <div className="panel-section-title"><div><h2>Dados da conta</h2><p>Cadastro e situação comercial.</p></div><Building2 size={21} aria-hidden="true"/></div>
          <dl className="panel-definition-list">
            <div><dt>Titular</dt><dd>{data.email || "Não informado"}</dd></div>
            <div><dt>Data de cadastro</dt><dd>{formatDate(data.createdAt)}</dd></div>
            <div><dt>Situação</dt><dd><span className={`panel-status is-${data.suspended ? "red" : data.active ? "green" : "amber"}`}>{data.suspended ? "Suspensa" : data.active ? "Ativa" : "Inativa"}</span></dd></div>
            <div><dt>Plano</dt><dd>{data.subscription.tier === "PRO" ? "Profissional" : "Teste gratuito"}</dd></div>
            <div><dt>Vigência</dt><dd>{formatDate(data.paidUntil || data.trialEndsAt)}</dd></div>
            <div><dt>Cobrança</dt><dd>{data.subscription.billingStatus ? readable(data.subscription.billingStatus) : "Sem situação registrada"}</dd></div>
          </dl>
          {!support && <button className="button secondary" onClick={() => { setError(""); setConfirm(true); }}>{data.suspended ? "Reativar conta" : "Suspender conta"}</button>}
        </section>
        <section className="panel data-panel">
          <div className="panel-section-title"><div><h2>Usuários associados</h2><p>Pessoas e perfis desta empresa.</p></div><Users size={21} aria-hidden="true"/></div>
          {data.members.length ? <ul className="panel-detail-list">{data.members.map(member => <li key={member.id}>
            <span className="panel-company-avatar" aria-hidden="true">{member.name.slice(0,2).toUpperCase()}</span>
            <span><strong>{member.name}</strong><small>{member.email}</small><small>{readable(member.role)}</small></span>
            <span className={`panel-status is-${member.active ? "green" : "amber"}`}>{member.active ? "Ativo" : "Desativado"}</span>
          </li>)}</ul> : <p>Nenhum usuário associado.</p>}
        </section>
      </div>
      {!support && <>
        <section className="panel data-panel"><h2>Pedidos de pagamento simulados</h2>
          {data.simulationOrders.length ? <ul>{data.simulationOrders.map((order, i) => <li key={`${order.createdAt}-${i}`}>{formatDate(order.createdAt)} · {order.paymentMethod} · {currency.format(order.amountCents / 100)} · {readable(order.status)}</li>)}</ul> : <p>Nenhum pedido simulado registrado.</p>}
          <Link to="/admin/assinaturas">Consultar eventos da plataforma</Link>
        </section>
        <Audit companyId={data.id} embedded />
      </>}
      <ConfirmDialog
        open={confirm}
        title={data.suspended ? "Reativar conta?" : "Suspender conta?"}
        description="Esta alteração afeta o acesso aos recursos da empresa e fica registrada na auditoria."
        confirmLabel={data.suspended ? "Reativar conta" : "Suspender conta"}
        busy={pending}
        error={error}
        onCancel={() => setConfirm(false)}
        onConfirm={() => void toggle(data)}
      />
    </>}</Result>
  </AdminShell>;
}

export function PlatformSettings() {
  const status = useResource(getSettings);
  const evolutionStatus: Record<string, string> = { AVAILABLE: "Disponível", UNAVAILABLE: "Indisponível", UNCONFIGURED: "Sem configuração" };
  return <AdminShell title="Configurações" subtitle="Saúde dos serviços e configuração das integrações.">
    <section className="panel data-panel"><h2>Serviços</h2>
      <Result resource={status}>{data => {
        const services = [
          { name: "API do SystemX", status: evolutionStatus[data.api] || "Estado desconhecido", tone: data.api === "AVAILABLE" ? "green" : "amber" },
          { name: "MySQL", status: data.database ? "Disponível" : "Indisponível", tone: data.database ? "green" : "red" },
          { name: "Evolution API", status: evolutionStatus[data.evolution] || "Estado desconhecido", tone: data.evolution === "AVAILABLE" ? "green" : "amber" },
          { name: "Stripe", status: data.stripeConfigured ? "Configurado" : "Sem configuração", tone: data.stripeConfigured ? "green" : "amber" },
          { name: "Pagamento simulado", status: data.simulationEnabled ? "Habilitado" : "Desabilitado", tone: data.simulationEnabled ? "green" : "blue" },
        ];
        return <dl className="panel-definition-list">{services.map(service => <div key={service.name}>
          <dt>{service.name}</dt><dd><span className={`panel-status is-${service.tone}`}>{service.status}</span></dd>
        </div>)}</dl>;
      }}</Result>
      <div className="panel-page-actions">
        <button className="button secondary" onClick={status.refresh} disabled={status.loading}>Atualizar serviços</button>
        <Link className="panel-action-link" to="/admin/canais">Configurar canais da operação interna <ArrowRight size={15} aria-hidden="true"/></Link>
      </div>
    </section>
  </AdminShell>;
}
