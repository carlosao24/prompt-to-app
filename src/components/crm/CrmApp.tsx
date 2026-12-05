import { Link, useNavigate } from "@tanstack/react-router";
import {
  BadgeDollarSign,
  BookOpen,
  GraduationCap,
  Inbox,
  LayoutDashboard,
  Landmark,
  Users,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { EMPRESA, metricas } from "@/lib/crm";
import { FormularioPublico } from "./FormularioPublico";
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
  const { state } = useCrm();
  const navigate = useNavigate();
  const equipo = state.vendedores.filter((v) => !v.eliminado);
  const vendedor = equipo.find((v) => v.id === rol);
  const rolActual = vendedor ? vendedor.id : rol === "publico" ? "publico" : "admin";

  let items: ItemNav[] = [];
  if (rolActual === "admin") {
    const porVerificar = metricas(state, new Date()).porVerificar;
    items = [
      { id: "resumen", etiqueta: "Resumen", icono: LayoutDashboard },
      { id: "pagos", etiqueta: "Pagos", icono: Landmark, ...(porVerificar > 0 ? { aviso: porVerificar } : {}) },
      { id: "equipo", etiqueta: "Equipo", icono: Users },
      { id: "servicios", etiqueta: "Servicios", icono: BookOpen },
    ];
  } else if (vendedor) {
    const nuevos = state.leads.filter((l) => l.vendedorId === vendedor.id && l.estado === "NUEVO").length;
    items = [
      { id: "leads", etiqueta: "Leads", icono: Inbox, ...(nuevos > 0 ? { aviso: nuevos } : {}) },
      { id: "ventas", etiqueta: "Mis ventas", icono: BadgeDollarSign },
      { id: "servicios", etiqueta: "Servicios", icono: BookOpen },
    ];
  }
  const tabActual = items.find((i) => i.id === tab)?.id ?? items[0]?.id ?? "";
  const subtitulo =
    rolActual === "admin" ? "Administradora · Andrea" : vendedor ? `Vendedor · ${vendedor.nombre}` : "Formulario público";

  return (
    <div className="min-h-screen bg-background lg:pl-64">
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
                <span className="rounded-full bg-sidebar-foreground px-2 text-xs font-bold text-sidebar">{item.aviso}</span>
              ) : null}
            </Link>
          ))}
          {items.length === 0 ? (
            <p className="rounded-xl bg-sidebar-accent p-3 text-sm text-sidebar-foreground/85">
              Así ve el formulario una persona que llega desde un anuncio en redes sociales.
            </p>
          ) : null}
        </nav>
        <div className="space-y-0.5 border-t border-sidebar-border pt-4 text-xs text-sidebar-foreground/70">
          <p>RUC {EMPRESA.ruc}</p>
          <p>{EMPRESA.telefono}</p>
          <p>{EMPRESA.redes}</p>
        </div>
      </aside>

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
          <label className="flex shrink-0 items-center gap-2 text-xs font-medium text-muted-foreground">
            <span className="hidden sm:inline">Ver como</span>
            <select
              aria-label="Cambiar vista"
              value={rolActual}
              onChange={(e) => void navigate({ to: "/", search: { rol: e.target.value } })}
              className="h-10 max-w-44 rounded-xl border border-input bg-card px-3 text-sm font-semibold text-foreground focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-hidden sm:max-w-none"
            >
              <option value="admin">Administradora (Andrea)</option>
              {equipo.map((v) => (
                <option key={v.id} value={v.id}>
                  Vendedor: {v.nombre}
                </option>
              ))}
              <option value="publico">Formulario público (cliente)</option>
            </select>
          </label>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-5 pb-28 lg:px-8 lg:py-8 lg:pb-12">
        {rolActual === "admin" ? (
          <VistaAdmin tab={tabActual} />
        ) : vendedor ? (
          <VistaVendedor vendedor={vendedor} tab={tabActual} />
        ) : (
          <FormularioPublico />
        )}
      </main>

      {items.length > 0 ? (
        <nav aria-label="Secciones" className="fixed inset-x-0 bottom-0 z-30 flex border-t bg-card lg:hidden">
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
              <span className={cn("relative flex h-7 w-12 items-center justify-center rounded-full", item.id === tabActual && "bg-secondary")}>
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
