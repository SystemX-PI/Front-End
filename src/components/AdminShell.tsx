import { useState } from "react";
import {
  ArrowDownToLine,
  BellRing,
  Menu,
  X,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  PlugZap,
  Send,
  Users,
  UserRound,
  Building2,
  CreditCard,
  LifeBuoy,
  ChevronRight,
} from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { BrandLogo } from "./BrandLogo";
import ThemeSwitcher from "./ThemeSwitcher";
import { useOperationBase } from "../hooks/useOperationBase";
import { getUserType, logout } from "../services/auth";

const navigation = [
  { label: "Operação", links: [
    { to: "/admin/dashboard", label: "Visão geral", icon: LayoutDashboard },
    { to: "/admin/contemplados", label: "Contemplados", icon: ClipboardList },
    { to: "/admin/baixas", label: "Baixas pendentes", icon: ArrowDownToLine },
    { to: "/admin/comunicacao", label: "Comunicação", icon: BellRing },
    { to: "/admin/disparo-manual", label: "Disparo manual", icon: Send },
  ] },
  { label: "Gestão", links: [
    { to: "/admin/clientes", label: "Clientes", icon: UserRound },
    { to: "/admin/cadastros", label: "Cadastros", icon: ClipboardList },
    { to: "/admin/auditoria", label: "Auditoria", icon: ClipboardList },
    { to: "/admin/usuarios", label: "Usuários", icon: Users, adminOnly: true },
    { to: "/admin/canais", label: "Canais internos", icon: PlugZap, adminOnly: true },
    { to: "/app", label: "Meu espaço", icon: LayoutDashboard, adminOnly: true },
  ] },
];
const platformNavigation = [{ label: "Plataforma", links: [
  { to: "/admin/dashboard", label: "Visão geral", icon: LayoutDashboard },
  { to: "/admin/empresas", label: "Empresas clientes", icon: Building2 },
  { to: "/admin/usuarios", label: "Usuários e acessos", icon: Users },
  { to: "/admin/assinaturas", label: "Planos e assinaturas", icon: CreditCard },
  { to: "/admin/auditoria", label: "Auditoria", icon: ClipboardList },
  { to: "/admin/configuracoes", label: "Configurações", icon: PlugZap },
  { to: "/admin/suporte", label: "Suporte", icon: LifeBuoy },
] }];

export default function AdminShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const navigate = useNavigate();
  const operationBase = useOperationBase();
  const [menuOpen, setMenuOpen] = useState(false);
  const isAdmin = getUserType() === "ADMINISTRADOR";
  const email = localStorage.getItem("userEmail") || "";

  async function handleLogout() {
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      navigate("/login", {
        replace: true,
        state: {
          logoutWarning:
            error instanceof Error
              ? error.message
              : "A sessão local foi encerrada, mas o backend não confirmou o logout.",
        },
      });
    }
  }

  if (operationBase === "/app") return <>
    <header className="workspace-heading"><div><h1>{title}</h1><p>{subtitle}</p></div></header>
    {children}
  </>;

  return (
    <div className="app-shell admin-app-shell system-panel">
      <a className="skip-link" href="#main-content">Ir para o conteúdo</a>
      <button type="button" className="panel-drawer-backdrop" aria-label="Fechar navegação"
        tabIndex={-1} hidden={!menuOpen} onClick={() => setMenuOpen(false)} />
      <aside className={`sidebar admin-sidebar ${menuOpen ? "menu-open" : ""}`}
        onKeyDown={event => {
          if (event.key !== "Escape" || !menuOpen) return;
          setMenuOpen(false);
          event.currentTarget.querySelector<HTMLButtonElement>(".mobile-menu-toggle")?.focus();
        }}>
        <div className="brand-row">
          <Link className="sidebar-brand-link" to="/admin/dashboard" aria-label="ConsorTech — visão geral" onClick={() => setMenuOpen(false)}>
            <BrandLogo compact />
            <span className="panel-brand-copy">
              <strong className="admin-brand-name">ConsorTech</strong>
              <small>{isAdmin ? "Gestão da plataforma" : "Operação interna"}</small>
            </span>
          </Link>
          <button className="mobile-menu-toggle" type="button" aria-label={menuOpen ? "Fechar menu" : "Abrir menu"} aria-expanded={menuOpen} aria-controls="main-navigation" onClick={() => setMenuOpen(value => !value)}>
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
        <nav id="main-navigation" className="sidebar-nav" aria-label={isAdmin ? "Navegação administrativa" : "Navegação da operação"}>
          {(isAdmin ? platformNavigation : navigation).map(({ label, links }) => (
            <div className="admin-nav-group" key={label}>
              <p className="admin-section-label">{label}</p>
              {links.filter(link => !("adminOnly" in link) || !link.adminOnly).map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to !== "/admin/empresas"}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}
                >
                  <Icon size={18} aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="panel-admin-account">
          {isAdmin ? <Link className="panel-account-identity" to="/app/perfil" aria-label="Meu perfil" onClick={() => setMenuOpen(false)}>
            <span className="panel-account-avatar" aria-hidden="true"><UserRound size={18} /></span>
            <span className="panel-account-copy"><strong>{email || "Administrador"}</strong><small>Administrador</small></span>
          </Link> : <div className="panel-account-identity">
            <span className="panel-account-avatar" aria-hidden="true"><UserRound size={18} /></span>
            <span className="panel-account-copy"><strong>{email || "Usuário conectado"}</strong><small>Operação</small></span>
          </div>}
          <button className="panel-account-logout" type="button" onClick={() => void handleLogout()}
            aria-label="Sair do sistema" title="Sair"><LogOut size={17} aria-hidden="true" /></button>
        </div>
      </aside>

      <div className="app-column">
        <header className="topbar">
          <div className="breadcrumb">
            <span>{isAdmin ? "Gestão da plataforma" : "Operação interna"}</span>
            <ChevronRight size={14} aria-hidden="true" />
            <strong aria-current="page">{title}</strong>
          </div>
          <ThemeSwitcher />
        </header>
        <main id="main-content" className="integration-main admin-main" tabIndex={-1}>
          <header className="panel-page-heading">
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </header>
          {children}
        </main>
      </div>
    </div>
  );
}
