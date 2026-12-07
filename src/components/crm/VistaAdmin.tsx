import { useEffect, useState, type FormEvent } from "react";
import {
  BadgeDollarSign,
  CheckCircle2,
  FileText,
  Inbox,
  Plus,
  Trash2,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { ESTADOS_LEAD, desglose, metricas, type EstadoLead, type Vendedor } from "@/lib/crm";
import { ConfigFormulario } from "./ConfigFormulario";
import { FacturaDialog } from "./Factura";
import {
  Barra,
  ETIQUETA_ESTADO,
  EstadoBadge,
  GrillaServicios,
  Kpi,
  Panel,
  RedBadge,
  Seccion,
  Vacio,
  dinero,
  fecha,
} from "./shared";
import { useCrm } from "./store";

export function VistaAdmin({ tab }: { tab: string }) {
  if (tab === "pagos") return <Pagos />;
  if (tab === "equipo") return <Equipo />;
  if (tab === "servicios") return <Catalogo />;
  if (tab === "formulario") return <ConfigFormulario />;
  return <Resumen />;
}

function Resumen() {
  const { state } = useCrm();
  const [factura, setFactura] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<EstadoLead | "TODOS">("TODOS");
  const visibles =
    filtro === "TODOS" ? state.leads : state.leads.filter((l) => l.estado === filtro);
  const m = metricas(state, new Date());
  const maxVendedor = Math.max(0, ...m.porVendedor.map((f) => f.totalVendido));
  const maxServicio = Math.max(0, ...m.rankingServicios.map((s) => s.cantidad));
  const nombreVendedor = (id: string | null) =>
    state.vendedores.find((v) => v.id === id)?.nombre ?? "Sin asignar";

  return (
    <div className="space-y-6">
      <Seccion
        titulo="Resumen del negocio"
        descripcion="Se actualiza al instante con cada lead, venta y pago confirmado."
      >
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Kpi
            icono={TrendingUp}
            etiqueta="Ingresos del mes"
            valor={dinero(m.ingresosMes)}
            nota="Sin IVA"
            destacado
          />
          <Kpi
            icono={BadgeDollarSign}
            etiqueta="Ventas concretadas"
            valor={String(m.ventasConcretadas)}
          />
          <Kpi
            icono={Wallet}
            etiqueta="Comisiones por pagar"
            valor={dinero(m.comisionesPorPagar)}
          />
          <Kpi
            icono={Inbox}
            etiqueta="Leads activos"
            valor={String(m.leadsActivos)}
            nota={`${m.porVerificar} por verificar · ${m.noProcedieron} no procedieron`}
          />
        </div>
      </Seccion>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <h3 className="text-lg font-bold">Ventas por vendedor</h3>
          <div className="mt-4 space-y-4">
            {m.porVendedor.map((f) => (
              <Barra
                key={f.vendedor.id}
                etiqueta={
                  f.vendedor.eliminado ? `${f.vendedor.nombre} (eliminado)` : f.vendedor.nombre
                }
                valor={f.totalVendido}
                max={maxVendedor}
                detalle={`${f.ventas.length} ventas · ${dinero(f.totalVendido)} · comisión ${dinero(f.comisiones)}`}
              />
            ))}
          </div>
        </Panel>
        <Panel>
          <h3 className="text-lg font-bold">Servicios más vendidos</h3>
          <div className="mt-4 space-y-4">
            {m.rankingServicios.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aún no hay ventas concretadas.</p>
            ) : (
              m.rankingServicios.map((s, i) => (
                <Barra
                  key={s.nombre}
                  etiqueta={`${i + 1}. ${s.nombre}`}
                  valor={s.cantidad}
                  max={maxServicio}
                  detalle={`${s.cantidad} · ${dinero(s.monto)}`}
                />
              ))
            )}
          </div>
        </Panel>
      </div>

      <Panel>
        <h3 className="text-lg font-bold">Todos los leads</h3>
        <div
          className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0"
          role="group"
          aria-label="Filtrar leads por estado"
        >
          {(["TODOS", ...ESTADOS_LEAD] as const).map((e) => {
            const total =
              e === "TODOS" ? state.leads.length : state.leads.filter((l) => l.estado === e).length;
            return (
              <button
                key={e}
                type="button"
                aria-pressed={filtro === e}
                onClick={() => setFiltro(e)}
                className={cn(
                  "shrink-0 rounded-full border px-3.5 py-2 text-sm font-medium transition",
                  filtro === e
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                {e === "TODOS" ? "Todos" : ETIQUETA_ESTADO[e]}{" "}
                <span className="tabular-nums opacity-70">{total}</span>
              </button>
            );
          })}
        </div>
        {visibles.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">No hay leads en este estado.</p>
        ) : null}
        <ul className="mt-3 divide-y">
          {visibles.map((lead) => (
            <li
              key={lead.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3"
            >
              <div className="min-w-0">
                <p className="truncate font-semibold">{lead.nombre}</p>
                <p className="truncate text-sm text-muted-foreground">
                  {nombreVendedor(lead.vendedorId)} · {fecha(lead.fechaCreacion)}
                </p>
                <div className="mt-1.5">
                  <RedBadge red={lead.red} />
                </div>
                {lead.respuestas.length > 0 ? (
                  <details className="mt-2 text-xs text-muted-foreground">
                    <summary className="cursor-pointer font-medium">
                      Respuestas adicionales ({lead.respuestas.length})
                    </summary>
                    <ul className="mt-1 space-y-0.5">
                      {lead.respuestas.map((r, i) => (
                        <li key={i} className="truncate">
                          <span className="font-medium text-foreground">{r.etiqueta}:</span>{" "}
                          {r.tipo === "checkbox" ? (r.valor ? "Sí" : "No") : String(r.valor)}
                        </li>
                      ))}
                    </ul>
                  </details>
                ) : null}
              </div>
              <div className="flex flex-col items-end gap-2">
                <EstadoBadge estado={lead.estado} />
                {lead.estado === "VENTA_CONCRETADA" ? (
                  <Button variant="ghost" size="sm" onClick={() => setFactura(lead.id)}>
                    <FileText /> Factura
                  </Button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </Panel>
      <FacturaDialog leadId={factura} onClose={() => setFactura(null)} />
    </div>
  );
}

function Pagos() {
  const { state, dispatch } = useCrm();
  const [ampliado, setAmpliado] = useState<string | null>(null);
  const pendientes = state.leads.filter((l) => l.estado === "POR_VERIFICAR" && l.venta);

  return (
    <Seccion
      titulo="Verificación de pagos"
      descripcion="Revisa el comprobante y confirma cuando el dinero esté en tu cuenta."
    >
      {pendientes.length === 0 ? (
        <Vacio>No hay pagos pendientes de verificar.</Vacio>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {pendientes.map((lead) => {
            const venta = lead.venta;
            if (!venta) return null;
            const vendedor = state.vendedores.find((v) => v.id === lead.vendedorId);
            return (
              <Panel key={lead.id} className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => setAmpliado(venta.voucherUrl)}
                  aria-label={`Ampliar comprobante de ${lead.nombre}`}
                  className="overflow-hidden rounded-xl border bg-muted"
                >
                  <img
                    src={venta.voucherUrl}
                    alt={`Comprobante de ${lead.nombre}`}
                    className="h-48 w-full object-contain"
                  />
                </button>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-bold">{lead.nombre}</h3>
                  <p className="text-sm text-muted-foreground">
                    {venta.servicioNombre} · {venta.cantidad}{" "}
                    {venta.cantidad === 1 ? "cupo" : "cupos"} × {dinero(venta.precio)}
                  </p>
                  <p className="text-sm text-muted-foreground">Cédula/RUC: {venta.cedula}</p>
                  <p className="mt-1 text-sm">
                    Debe ingresar{" "}
                    <span className="font-semibold">
                      {dinero(desglose(venta.precio, venta.cantidad).total)}
                    </span>{" "}
                    (con IVA)
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Vendedor:{" "}
                    {vendedor
                      ? `${vendedor.nombre} · comisión ${vendedor.comision}%`
                      : "Sin asignar"}
                  </p>
                </div>
                <Button
                  onClick={() => {
                    dispatch({
                      tipo: "CONFIRMAR_PAGO",
                      leadId: lead.id,
                      ahora: new Date().toISOString(),
                    });
                    toast.success(`Pago de ${lead.nombre} confirmado`, {
                      description: "Comisión liberada y factura habilitada.",
                    });
                  }}
                >
                  <CheckCircle2 /> Confirmar Pago en Banca
                </Button>
              </Panel>
            );
          })}
        </div>
      )}
      <Dialog open={ampliado !== null} onOpenChange={(abierto) => !abierto && setAmpliado(null)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Comprobante de transferencia</DialogTitle>
            <DialogDescription>Subido por el vendedor al registrar la venta.</DialogDescription>
          </DialogHeader>
          {ampliado ? (
            <img src={ampliado} alt="Comprobante ampliado" className="w-full rounded-xl border" />
          ) : null}
        </DialogContent>
      </Dialog>
    </Seccion>
  );
}

function FilaVendedor({ vendedor }: { vendedor: Vendedor }) {
  const { dispatch } = useCrm();
  const [borrador, setBorrador] = useState(String(vendedor.comision));
  useEffect(() => setBorrador(String(vendedor.comision)), [vendedor.comision]);
  const operativo = vendedor.estado === "OPERATIVO";

  return (
    <Panel className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
      <div className="min-w-0">
        <h3 className="truncate font-bold">{vendedor.nombre}</h3>
        <p
          className={
            operativo ? "text-sm font-medium text-success" : "text-sm font-medium text-warning"
          }
        >
          {operativo ? "Operativo · recibe leads" : "Vacaciones · no recibe leads"}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <label className="flex items-center gap-2 text-sm">
          <Switch
            checked={operativo}
            aria-label={`${vendedor.nombre} operativo`}
            onCheckedChange={(activo) =>
              dispatch({
                tipo: "CAMBIAR_ESTADO_VENDEDOR",
                vendedorId: vendedor.id,
                estado: activo ? "OPERATIVO" : "VACACIONES",
              })
            }
          />
          Operativo
        </label>
        <label className="flex items-center gap-2 text-sm">
          Comisión
          <Input
            type="number"
            min={0}
            max={100}
            step={0.5}
            aria-label={`Comisión de ${vendedor.nombre}`}
            value={borrador}
            onChange={(e) => {
              setBorrador(e.target.value);
              const n = Number(e.target.value);
              if (e.target.value !== "" && Number.isFinite(n) && n >= 0 && n <= 100) {
                dispatch({ tipo: "EDITAR_COMISION", vendedorId: vendedor.id, comision: n });
              }
            }}
            onBlur={() => setBorrador(String(vendedor.comision))}
            className="h-9 w-20"
          />
          %
        </label>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Eliminar a ${vendedor.nombre}`}
          className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          onClick={() => {
            if (
              window.confirm(
                `¿Eliminar a ${vendedor.nombre}? Sus leads abiertos se repartirán entre el resto del equipo.`,
              )
            ) {
              dispatch({ tipo: "ELIMINAR_VENDEDOR", vendedorId: vendedor.id });
              toast.success(`${vendedor.nombre} fue eliminado del equipo`);
            }
          }}
        >
          <Trash2 />
        </Button>
      </div>
    </Panel>
  );
}

function Equipo() {
  const { state, dispatch } = useCrm();
  const [nombre, setNombre] = useState("");
  const [comision, setComision] = useState("10");
  const equipo = state.vendedores.filter((v) => !v.eliminado);

  const agregar = (e: FormEvent) => {
    e.preventDefault();
    const n = Number(comision);
    if (!nombre.trim() || !Number.isFinite(n) || n < 0 || n > 100) {
      toast.error("Escribe el nombre y una comisión entre 0 y 100.");
      return;
    }
    dispatch({ tipo: "AGREGAR_VENDEDOR", nombre: nombre.trim(), comision: n });
    toast.success(`${nombre.trim()} se unió al equipo`);
    setNombre("");
  };

  return (
    <Seccion
      titulo="Equipo de ventas"
      descripcion="Los leads nuevos se reparten por turnos entre quienes están operativos."
    >
      <div className="space-y-3">
        {equipo.length === 0 ? (
          <Vacio>No hay vendedores en el equipo.</Vacio>
        ) : (
          equipo.map((v) => <FilaVendedor key={v.id} vendedor={v} />)
        )}
      </div>
      <Panel>
        <h3 className="text-lg font-bold">Agregar vendedor</h3>
        <form
          onSubmit={agregar}
          className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_8rem_auto] sm:items-end"
        >
          <div className="space-y-1.5">
            <Label htmlFor="nuevo-vendedor">Nombre</Label>
            <Input id="nuevo-vendedor" value={nombre} onChange={(e) => setNombre(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="nueva-comision">Comisión (%)</Label>
            <Input
              id="nueva-comision"
              type="number"
              min={0}
              max={100}
              step={0.5}
              value={comision}
              onChange={(e) => setComision(e.target.value)}
            />
          </div>
          <Button type="submit">
            <Plus /> Agregar
          </Button>
        </form>
      </Panel>
    </Seccion>
  );
}

function Catalogo() {
  const { state, dispatch } = useCrm();
  const [nombre, setNombre] = useState("");
  const [precio, setPrecio] = useState("");
  const [dato, setDato] = useState("");

  const agregar = (e: FormEvent) => {
    e.preventDefault();
    const p = Number(precio);
    if (!nombre.trim() || !dato.trim() || precio === "" || !Number.isFinite(p) || p <= 0) {
      toast.error("Completa nombre, precio mayor a 0 y dato adicional.");
      return;
    }
    dispatch({
      tipo: "AGREGAR_SERVICIO",
      nombre: nombre.trim(),
      precio: p,
      datoAdicional: dato.trim(),
    });
    toast.success("Servicio agregado al catálogo");
    setNombre("");
    setPrecio("");
    setDato("");
  };

  return (
    <Seccion
      titulo="Catálogo de servicios"
      descripcion="Precios sin IVA. Solo tú puedes agregar o eliminar servicios."
    >
      <GrillaServicios
        servicios={state.servicios}
        onEliminar={(s) => {
          if (window.confirm(`¿Eliminar "${s.nombre}" del catálogo?`)) {
            dispatch({ tipo: "ELIMINAR_SERVICIO", servicioId: s.id });
            toast.success("Servicio eliminado");
          }
        }}
      />
      <Panel>
        <h3 className="text-lg font-bold">Agregar servicio</h3>
        <form
          onSubmit={agregar}
          className="mt-3 grid gap-3 md:grid-cols-[minmax(0,1.3fr)_8rem_minmax(0,1fr)_auto] md:items-end"
        >
          <div className="space-y-1.5">
            <Label htmlFor="servicio-nombre">Nombre</Label>
            <Input
              id="servicio-nombre"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="servicio-precio">Precio (USD)</Label>
            <Input
              id="servicio-precio"
              type="number"
              min={0}
              step={0.01}
              value={precio}
              onChange={(e) => setPrecio(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="servicio-dato">Dato adicional</Label>
            <Input
              id="servicio-dato"
              value={dato}
              onChange={(e) => setDato(e.target.value)}
              placeholder="Duración: 4 semanas"
            />
          </div>
          <Button type="submit">
            <Plus /> Agregar
          </Button>
        </form>
      </Panel>
    </Seccion>
  );
}
