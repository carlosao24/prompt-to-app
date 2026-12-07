import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  BadgeDollarSign,
  BookOpen,
  ClipboardList,
  GraduationCap,
  Inbox,
  LayoutDashboard,
  Landmark,
  LogIn,
  LogOut,
  Users,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { EMPRESA, metricas } from "@/lib/crm";
import { FormularioPublico } from "./FormularioPublico";
import { Login } from "./Login";
import { useCrm } from "./store";
import { VistaAdmin } from "./VistaAdmin";
import { VistaVendedor } from "./VistaVendedor";

interface ItemNav {
  id: string;
  etiqueta: string;
  icono: LucideIcon;
  aviso?: number;
}

export function CrmApp({ rol, tab }: { rol: string; tab: string }) {
  const { state, dispatch } = useCrm();
  const navigate = useNavigate();
  const sesion = state.sesion;
  const equipo = state.vendedores.filter((v) => !v.eliminado);
  const vendedor = equipo.find((v) => v.id === rol);

  // El panel interno solo es visible con sesión activa del rol correspondiente.
  let rolActual: string;
  if (rol === "publico") {
    rolActual = "publico";
  } else if (rol === "login" || rol === "admin" || vendedor) {
    if (sesion?.tipo === "ADMIN") {
      rolActual = rol === "admin" || rol === "login" ? "admin" : "login";
    } else if (sesion?.tipo === "VENDEDOR") {
      rolActual = rol === sesion.vendedorId || rol === "login" ? sesion.vendedorId : "login";
    } else {
      rolActual = "login";
    }
  } else {
    rolActual = "publico";
  }

  const vendedorActivo =
    rolActual !== "publico" && rolActual !== "login" && rolActual !== "admin"
      ? equipo.find((v) => v.id === rolActual)
      : undefined;

  const cerrarSesion = () => {
    dispatch({ tipo: "CERRAR_SESION" });
    void navigate({ to: "/", search: { rol: "publico", tab: "" } });
  };

  let items: ItemNav[] = [];
  if (rolActual === "admin") {
    const porVerificar = metricas(state, new Date()).porVerificar;
    items = [
      { id: "resumen", etiqueta: "Resumen", icono: LayoutDashboard },
      {
        id: "pagos",
        etiqueta: "Pagos",
        icono: Landmark,
        ...(porVerificar > 0 ? { aviso: porVerificar } : {}),
      },
      { id: "equipo", etiqueta: "Equipo", icono: Users },
      { id: "servicios", etiqueta: "Servicios", icono: BookOpen },
      { id: "formulario", etiqueta: "Formulario", icono: ClipboardList },
    ];
  } else if (vendedorActivo) {
    const nuevos = state.leads.filter(
      (l) => l.vendedorId === vendedorActivo.id && l.estado === "NUEVO",
    ).length;
    items = [
      { id: "leads", etiqueta: "Leads", icono: Inbox, ...(nuevos > 0 ? { aviso: nuevos } : {}) },
      { id: "ventas", etiqueta: "Mis ventas", icono: BadgeDollarSign },
      { id: "servicios", etiqueta: "Servicios", icono: BookOpen },
    ];
  }
  const tabActual = items.find((i) => i.id === tab)?.id ?? items[0]?.id ?? "";
  const subtitulo =
    rolActual === "admin"
      ? "Administradora · Andrea"
      : vendedorActivo
        ? `Vendedor · ${vendedorActivo.nombre}`
        : rolActual === "login"
          ? "Iniciar sesión · Equipo interno"
          : "Formulario público";

  return (
    <div className="min-h-screen bg-background lg:pl-64">
      {items.length > 0 ? (
        <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col bg-sidebar p-4 text-sidebar-foreground lg:flex">
          <Marca />
          <nav aria-label="Secciones" className="mt-8 flex flex-1 flex-col gap-1">
            {items.map((item) => (
              <Link
                key={item.id}
                to="/"
                search={{ rol: rolActual, tab: item.id }}
                aria-current={item.id === tabActual ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                  item.id === tabActual
                    ? "bg-sidebar-primary text-sidebar-primary-foreground"
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                )}
              >
                <item.icono className="size-4.5 shrink-0" />
                <span className="flex-1">{item.etiqueta}</span>
                {item.aviso ? (
                  <span className="rounded-full bg-sidebar-foreground px-2 text-xs font-bold text-sidebar">
                    {item.aviso}
                  </span>
                ) : null}
              </Link>
            ))}
            <Link
              to="/"
              search={{ rol: "publico", tab: "" }}
              className="mt-2 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-sidebar-foreground/80 transition hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            >
              <GraduationCap className="size-4.5 shrink-0" />
              <span className="flex-1">Ver formulario público</span>
            </Link>
          </nav>
          <button
            type="button"
            onClick={cerrarSesion}
            className="mb-3 flex items-center gap-3 rounded-xl bg-sidebar-accent px-3 py-2.5 text-sm font-semibold text-sidebar-accent-foreground transition hover:bg-sidebar-accent/70"
          >
            <LogOut className="size-4.5" /> Cerrar sesión
          </button>
          <div className="space-y-0.5 border-t border-sidebar-border pt-4 text-xs text-sidebar-foreground/70">
            <p>RUC {EMPRESA.ruc}</p>
            <p>{EMPRESA.telefono}</p>
            <p>{EMPRESA.redes}</p>
          </div>
        </aside>
      ) : null}

      <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground lg:hidden">
              <GraduationCap className="size-5" />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold sm:text-lg">Andrea Educatips</h1>
              <p className="truncate text-xs text-muted-foreground">{subtitulo}</p>
            </div>
          </div>
          {sesion ? (
            <div className="flex shrink-0 items-center gap-2">
              <span className="hidden max-w-40 truncate text-xs font-semibold text-muted-foreground sm:block">
                {sesion.tipo === "ADMIN" ? "Administradora" : "Vendedor"} · {sesion.nombre}
              </span>
              {rolActual === "publico" ? (
                <Link
                  to="/"
                  search={{ rol: sesion.tipo === "ADMIN" ? "admin" : sesion.vendedorId, tab: "" }}
                  className="flex h-10 items-center gap-2 rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
                >
                  <ArrowLeft className="size-4" />
                  <span className="hidden sm:inline">
                    {sesion.tipo === "ADMIN"
                      ? "Volver al Panel de Administradora"
                      : "Volver a mi panel"}
                  </span>
                  <span className="sm:hidden">Volver al panel</span>
                </Link>
              ) : (
                <Link
                  to="/"
                  search={{ rol: "publico", tab: "" }}
                  className="hidden h-10 items-center rounded-xl border border-input px-3 text-sm font-medium transition hover:bg-accent sm:flex"
                >
                  Formulario cliente
                </Link>
              )}
              <button
                type="button"
                onClick={cerrarSesion}
                className="flex h-10 items-center gap-2 rounded-xl bg-destructive px-3 text-sm font-semibold text-destructive-foreground transition hover:opacity-90"
              >
                <LogOut className="size-4" />
                <span className="hidden sm:inline">Cerrar sesión</span>
                <span className="sm:hidden">Salir</span>
              </button>
            </div>
          ) : rolActual === "publico" ? (
            <Link
              to="/"
              search={{ rol: "login", tab: "" }}
              className="flex h-10 shrink-0 items-center gap-2 rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
            >
              <LogIn className="size-4" />
              <span className="hidden sm:inline">Iniciar sesión (equipo)</span>
              <span className="sm:hidden">Entrar</span>
            </Link>
          ) : (
            <Link
              to="/"
              search={{ rol: "publico", tab: "" }}
              className="flex h-10 shrink-0 items-center gap-2 rounded-xl border border-input bg-card px-3 text-sm font-semibold transition hover:bg-accent"
            >
              Formulario cliente
            </Link>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-5 pb-28 lg:px-8 lg:py-8 lg:pb-12">
        {rolActual === "admin" ? (
          <VistaAdmin tab={tabActual} />
        ) : vendedorActivo ? (
          <VistaVendedor vendedor={vendedorActivo} tab={tabActual} />
        ) : rolActual === "login" ? (
          <Login />
        ) : (
          <div className="space-y-5">
            {sesion ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-warning/40 bg-highlight/40 px-4 py-3">
                <p className="min-w-0 text-sm font-medium">
                  Vista de comprobación: así ve el formulario un cliente que llega de redes
                  sociales.
                </p>
                <Link
                  to="/"
                  search={{ rol: sesion.tipo === "ADMIN" ? "admin" : sesion.vendedorId, tab: "" }}
                  className="flex h-10 shrink-0 items-center gap-2 rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
                >
                  <ArrowLeft className="size-4" />
                  {sesion.tipo === "ADMIN"
                    ? "Volver al Panel de Administradora"
                    : "Volver a mi panel"}
                </Link>
              </div>
            ) : null}
            <FormularioPublico />
          </div>
        )}
      </main>

      {items.length > 0 ? (
        <nav
          aria-label="Secciones"
          className="fixed inset-x-0 bottom-0 z-30 flex border-t bg-card lg:hidden"
        >
          {items.map((item) => (
            <Link
              key={item.id}
              to="/"
              search={{ rol: rolActual, tab: item.id }}
              aria-current={item.id === tabActual ? "page" : undefined}
              className={cn(
                "relative flex min-w-0 flex-1 flex-col items-center gap-1 px-1 pt-2.5 pb-3 text-[11px] font-medium",
                item.id === tabActual ? "text-primary" : "text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "relative flex h-7 w-12 items-center justify-center rounded-full",
                  item.id === tabActual && "bg-secondary",
                )}
              >
                <item.icono className="size-5" />
                {item.aviso ? (
                  <span className="absolute -top-1 right-0 rounded-full bg-highlight px-1.5 text-[10px] font-bold text-highlight-foreground">
                    {item.aviso}
                  </span>
                ) : null}
              </span>
              <span className="truncate">{item.etiqueta}</span>
            </Link>
          ))}
        </nav>
      ) : null}
    </div>
  );
}

function Marca() {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sidebar-primary text-sidebar-primary-foreground">
        <GraduationCap className="size-5.5" />
      </span>
      <div>
        <p className="font-display text-base leading-tight font-bold">Andrea Educatips</p>
        <p className="text-xs text-sidebar-foreground/70">CRM de leads y ventas</p>
      </div>
    </div>
  );
}
