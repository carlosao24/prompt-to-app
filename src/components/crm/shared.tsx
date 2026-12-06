import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { EstadoLead, Red, Servicio } from "@/lib/crm";

const moneda = new Intl.NumberFormat("es-EC", { style: "currency", currency: "USD" });
export const dinero = (n: number) => moneda.format(n);

export const fecha = (iso: string) =>
  new Date(iso).toLocaleDateString("es-EC", { day: "2-digit", month: "short", year: "numeric" });

export const ETIQUETA_ESTADO: Record<EstadoLead, string> = {
  NUEVO: "Nuevo",
  GESTIONANDO: "Gestionando",
  POR_VERIFICAR: "Por verificar",
  VENTA_CONCRETADA: "Venta concretada",
  NO_PROCEDIO: "No procedió",
};

const CLASE_ESTADO: Record<EstadoLead, string> = {
  NUEVO: "bg-info/12 text-info",
  GESTIONANDO: "bg-warning/15 text-warning",
  POR_VERIFICAR: "bg-highlight/40 text-highlight-foreground",
  VENTA_CONCRETADA: "bg-success/12 text-success",
  NO_PROCEDIO: "bg-destructive/10 text-destructive",
};

export function EstadoBadge({ estado }: { estado: EstadoLead }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-semibold",
        CLASE_ESTADO[estado],
      )}
    >
      {ETIQUETA_ESTADO[estado]}
    </span>
  );
}

const SIGLA_RED: Record<Red, string> = { Instagram: "IG", Facebook: "FB", TikTok: "TT", X: "X" };

export function RedBadge({ red }: { red: Red }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border bg-card py-0.5 pr-2.5 pl-0.5 text-xs font-medium">
      <span className="flex size-5 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground">
        {SIGLA_RED[red]}
      </span>
      {red}
    </span>
  );
}

export function Seccion({
  titulo,
  descripcion,
  children,
  accion,
}: {
  titulo: string;
  descripcion?: string;
  children: ReactNode;
  accion?: ReactNode;
}) {
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-bold sm:text-2xl">{titulo}</h2>
          {descripcion ? <p className="mt-1 text-sm text-muted-foreground">{descripcion}</p> : null}
        </div>
        {accion}
      </div>
      {children}
    </section>
  );
}

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("rounded-2xl border bg-card p-4 shadow-(--shadow-soft) sm:p-5", className)}>
      {children}
    </div>
  );
}

export function Kpi({
  icono: Icono,
  etiqueta,
  valor,
  nota,
  destacado,
}: {
  icono: LucideIcon;
  etiqueta: string;
  valor: string;
  nota?: string;
  destacado?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border p-4 shadow-(--shadow-soft)",
        destacado ? "border-primary bg-primary text-primary-foreground" : "bg-card",
      )}
    >
      <div
        className={cn(
          "flex size-9 items-center justify-center rounded-xl",
          destacado ? "bg-highlight text-highlight-foreground" : "bg-secondary text-primary",
        )}
      >
        <Icono className="size-4.5" />
      </div>
      <p className={cn("mt-3 text-xs font-medium", destacado ? "opacity-80" : "text-muted-foreground")}>
        {etiqueta}
      </p>
      <p className="font-display text-2xl font-bold tabular-nums">{valor}</p>
      {nota ? (
        <p className={cn("mt-0.5 text-xs", destacado ? "opacity-75" : "text-muted-foreground")}>{nota}</p>
      ) : null}
    </div>
  );
}

export function Barra({ etiqueta, valor, detalle, max }: { etiqueta: string; valor: number; detalle: string; max: number }) {
  const pct = max > 0 ? Math.max(4, Math.round((valor / max) * 100)) : 0;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="min-w-0 truncate font-medium">{etiqueta}</span>
        <span className="shrink-0 text-muted-foreground tabular-nums">{detalle}</span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function Vacio({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed bg-card/60 px-4 py-10 text-center text-sm text-muted-foreground">
      {children}
    </div>
  );
}

/**
 * Catálogo de servicios. Regla fija: 2 columnas en móvil, 3 en tablet y 5 en escritorio;
 * cada tarjeta muestra solo nombre, precio y dato adicional.
 */
export function GrillaServicios({
  servicios,
  seleccionado,
  onSeleccionar,
  onEliminar,
}: {
  servicios: Servicio[];
  seleccionado?: string;
  onSeleccionar?: (id: string) => void;
  onEliminar?: (servicio: Servicio) => void;
}) {
  if (servicios.length === 0) return <Vacio>Aún no hay servicios en el catálogo.</Vacio>;
  return (
    <div
      className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5"
      {...(onSeleccionar ? { role: "radiogroup", "aria-label": "Servicio de interés" } : {})}
    >
      {servicios.map((s) => {
        const activo = seleccionado === s.id;
        const contenido = (
          <>
            <p className="text-sm leading-snug font-semibold">{s.nombre}</p>
            <p className="mt-2 font-display text-xl font-bold text-primary tabular-nums">{dinero(s.precio)}</p>
            <p className="mt-1 text-xs text-muted-foreground">{s.datoAdicional}</p>
          </>
        );
        const clase = cn(
          "relative flex h-full flex-col rounded-2xl border bg-card p-3.5 text-left shadow-(--shadow-soft) transition",
          activo && "border-primary ring-2 ring-primary/30",
        );
        if (onSeleccionar) {
          return (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={activo}
              onClick={() => onSeleccionar(s.id)}
              className={cn(clase, "hover:border-primary/60 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden")}
            >
              {contenido}
            </button>
          );
        }
        return (
          <div key={s.id} className={cn(clase, onEliminar && "pr-10")}>
            {contenido}
            {onEliminar ? (
              <button
                type="button"
                onClick={() => onEliminar(s)}
                aria-label={`Eliminar ${s.nombre}`}
                className="absolute top-2 right-2 flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 className="size-4" />
              </button>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
