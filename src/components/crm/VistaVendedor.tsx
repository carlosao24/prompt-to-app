import { useState } from "react";
import {
  BadgeDollarSign,
  FileText,
  Mail,
  MessageCircle,
  Minus,
  Percent,
  Phone,
  Plus,
  Receipt,
  Upload,
  Wallet,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  CUPOS_MAX,
  ESTADOS_LEAD,
  cantidadValida,
  cedulaValida,
  comprobanteDemo,
  desglose,
  estaAbierto,
  montoVenta,
  resumenVendedor,
  type EstadoLead,
  type Lead,
  type Vendedor,
} from "@/lib/crm";
import { FacturaDialog } from "./Factura";
import {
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

export function VistaVendedor({ vendedor, tab }: { vendedor: Vendedor; tab: string }) {
  const { state } = useCrm();
  return (
    <div className="space-y-5">
      {vendedor.estado === "VACACIONES" ? (
        <p className="rounded-2xl bg-highlight/40 px-4 py-3 text-sm font-medium text-highlight-foreground">
          {vendedor.nombre} está de vacaciones: no recibe leads nuevos hasta volver a estar
          operativo.
        </p>
      ) : null}
      {tab === "ventas" ? (
        <MisVentas vendedor={vendedor} />
      ) : tab === "servicios" ? (
        <Seccion
          titulo="Servicios y precios"
          descripcion="Precios sin IVA, para consultar mientras atiendes a un cliente."
        >
          <GrillaServicios servicios={state.servicios} />
        </Seccion>
      ) : (
        <Bandeja vendedor={vendedor} />
      )}
    </div>
  );
}

function Bandeja({ vendedor }: { vendedor: Vendedor }) {
  const { state, dispatch } = useCrm();
  const [filtro, setFiltro] = useState<EstadoLead | "TODOS">("TODOS");
  const [venta, setVenta] = useState<Lead | null>(null);
  const [factura, setFactura] = useState<string | null>(null);
  // Los leads marcados "No procedió" salen de la bandeja; Andrea los sigue viendo en su lista.
  const mios = state.leads.filter(
    (l) => l.vendedorId === vendedor.id && l.estado !== "NO_PROCEDIO",
  );
  const estados = ESTADOS_LEAD.filter((e) => e !== "NO_PROCEDIO");

  const descartar = (lead: Lead) => {
    if (!window.confirm(`¿Marcar a ${lead.nombre} como "No procedió"? Saldrá de tu bandeja.`))
      return;
    dispatch({ tipo: "NO_PROCEDIO", leadId: lead.id });
    toast.info(`${lead.nombre} marcado como "No procedió"`, {
      description: "Ya no aparece en tu bandeja. Andrea lo verá en su lista.",
    });
  };
  const visibles = filtro === "TODOS" ? mios : mios.filter((l) => l.estado === filtro);

  const contactar = (lead: Lead, medio: string) => {
    dispatch({ tipo: "CONTACTAR", leadId: lead.id });
    toast.info(`${medio} con ${lead.nombre} (simulado)`, { description: lead.telefono });
  };

  return (
    <Seccion titulo="Leads asignados" descripcion={`${mios.length} en tu bandeja`}>
      <div
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0"
        role="group"
        aria-label="Filtrar por estado"
      >
        {(["TODOS", ...estados] as const).map((e) => {
          const total = e === "TODOS" ? mios.length : mios.filter((l) => l.estado === e).length;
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
        <Vacio>No hay leads en este estado.</Vacio>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {visibles.map((lead) => {
            const servicio =
              lead.venta?.servicioNombre ??
              state.servicios.find((s) => s.id === lead.servicioId)?.nombre ??
              "Servicio retirado del catálogo";
            const abierto = estaAbierto(lead.estado);
            return (
              <Panel key={lead.id} className="flex flex-col">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-bold">{lead.nombre}</h3>
                    <p className="text-sm text-muted-foreground">{servicio}</p>
                  </div>
                  <EstadoBadge estado={lead.estado} />
                </div>
                <div className="mt-3 flex-1 space-y-1.5 text-sm">
                  <RedBadge red={lead.red} />
                  <p className="flex items-center gap-2">
                    <Phone className="size-4 shrink-0 text-muted-foreground" />
                    {lead.telefono}
                  </p>
                  <p className="flex min-w-0 items-center gap-2">
                    <Mail className="size-4 shrink-0 text-muted-foreground" />
                    <span className="truncate">{lead.correo}</span>
                  </p>
                  {lead.respuestas.length > 0 ? (
                    <details className="rounded-xl bg-muted/60 px-3 py-2 text-xs">
                      <summary className="cursor-pointer font-semibold">
                        Contexto del cliente ({lead.respuestas.length})
                      </summary>
                      <ul className="mt-1.5 space-y-1">
                        {lead.respuestas.map((r, i) => (
                          <li key={i}>
                            <span className="font-medium">{r.etiqueta}:</span>{" "}
                            {r.tipo === "checkbox" ? (r.valor ? "Sí" : "No") : String(r.valor)}
                          </li>
                        ))}
                      </ul>
                    </details>
                  ) : null}
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {abierto ? (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => contactar(lead, "Abriendo WhatsApp")}
                      >
                        <MessageCircle /> WhatsApp
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => contactar(lead, "Llamando")}
                      >
                        <Phone /> Llamar
                      </Button>
                      <Button size="sm" onClick={() => setVenta(lead)}>
                        <Receipt /> Registrar venta
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => descartar(lead)}
                      >
                        <XCircle /> No procedió
                      </Button>
                    </>
                  ) : lead.estado === "POR_VERIFICAR" ? (
                    <p className="text-sm text-muted-foreground">
                      Comprobante enviado. Esperando que Andrea confirme el pago.
                    </p>
                  ) : (
                    <Button variant="outline" size="sm" onClick={() => setFactura(lead.id)}>
                      <FileText /> Ver / Descargar factura
                    </Button>
                  )}
                </div>
              </Panel>
            );
          })}
        </div>
      )}
      {venta ? <RegistrarVenta key={venta.id} lead={venta} onClose={() => setVenta(null)} /> : null}
      <FacturaDialog leadId={factura} onClose={() => setFactura(null)} />
    </Seccion>
  );
}

function RegistrarVenta({ lead, onClose }: { lead: Lead; onClose: () => void }) {
  const { state, dispatch } = useCrm();
  const [servicioId, setServicioId] = useState(
    state.servicios.some((s) => s.id === lead.servicioId)
      ? lead.servicioId
      : (state.servicios[0]?.id ?? ""),
  );
  const [cantidadTexto, setCantidadTexto] = useState("1");
  const [cedula, setCedula] = useState("");
  const [voucher, setVoucher] = useState("");
  const servicio = state.servicios.find((s) => s.id === servicioId);
  const cantidad = Number(cantidadTexto);
  const cantidadOk = cantidadTexto.trim() !== "" && cantidadValida(cantidad);
  const montos = servicio && cantidadOk ? desglose(servicio.precio, cantidad) : null;
  const listo = Boolean(servicio) && cantidadOk && cedulaValida(cedula) && voucher !== "";
  const ajustar = (delta: number) =>
    setCantidadTexto(String(Math.min(CUPOS_MAX, Math.max(1, (cantidadOk ? cantidad : 1) + delta))));

  const guardar = () => {
    if (!servicio || !listo) return;
    dispatch({
      tipo: "REGISTRAR_VENTA",
      leadId: lead.id,
      servicioId,
      cantidad,
      cedula: cedula.trim(),
      voucherUrl: voucher,
      ahora: new Date().toISOString(),
    });
    toast.success("Venta registrada", {
      description: "Queda por verificar hasta que Andrea confirme el pago.",
    });
    onClose();
  };

  return (
    <Dialog open onOpenChange={(abierto) => !abierto && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Registrar venta</DialogTitle>
          <DialogDescription>Cliente: {lead.nombre}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="venta-servicio">Servicio adquirido</Label>
            <select
              id="venta-servicio"
              value={servicioId}
              onChange={(e) => setServicioId(e.target.value)}
              className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-hidden"
            >
              {state.servicios.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre} — {dinero(s.precio)}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="venta-cantidad">Cantidad de cupos</Label>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Quitar un cupo"
                onClick={() => ajustar(-1)}
                disabled={!cantidadOk || cantidad <= 1}
              >
                <Minus />
              </Button>
              <Input
                id="venta-cantidad"
                type="number"
                inputMode="numeric"
                min={1}
                max={CUPOS_MAX}
                step={1}
                value={cantidadTexto}
                onChange={(e) => setCantidadTexto(e.target.value)}
                className="w-24 text-center tabular-nums"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Agregar un cupo"
                onClick={() => ajustar(1)}
                disabled={cantidadOk && cantidad >= CUPOS_MAX}
              >
                <Plus />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Un cupo por cada persona que recibe el servicio (por ejemplo, empleados de una
              empresa).
            </p>
            {!cantidadOk ? (
              <p className="text-xs text-destructive">
                Escribe un número entero entre 1 y {CUPOS_MAX}.
              </p>
            ) : null}
          </div>
          {servicio && montos ? (
            <dl className="space-y-1 rounded-xl bg-muted p-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">
                  {cantidad} × {dinero(servicio.precio)}
                </dt>
                <dd className="tabular-nums">{dinero(montos.subtotal)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">IVA (15%)</dt>
                <dd className="tabular-nums">{dinero(montos.iva)}</dd>
              </div>
              <div className="flex justify-between gap-3 font-semibold">
                <dt>Total a transferir</dt>
                <dd className="tabular-nums">{dinero(montos.total)}</dd>
              </div>
            </dl>
          ) : null}
          <div className="space-y-1.5">
            <Label htmlFor="venta-cedula">Cédula / RUC del cliente (obligatorio)</Label>
            <Input
              id="venta-cedula"
              inputMode="numeric"
              value={cedula}
              onChange={(e) => setCedula(e.target.value)}
              placeholder="10 o 13 dígitos"
            />
            {cedula && !cedulaValida(cedula) ? (
              <p className="text-xs text-destructive">Debe tener 10 o 13 dígitos.</p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="venta-voucher">
              Foto del comprobante de transferencia (obligatorio)
            </Label>
            <Input
              id="venta-voucher"
              type="file"
              accept="image/*"
              onChange={(e) => {
                const archivo = e.target.files?.[0];
                if (archivo) setVoucher(URL.createObjectURL(archivo));
              }}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!montos}
              onClick={() =>
                montos &&
                setVoucher(
                  comprobanteDemo(lead.nombre, montos.total, `TRX-${lead.id.toUpperCase()}`),
                )
              }
            >
              <Upload /> Usar comprobante de ejemplo
            </Button>
            {voucher ? (
              <img
                src={voucher}
                alt="Vista previa del comprobante"
                className="max-h-56 rounded-xl border object-contain"
              />
            ) : null}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={guardar} disabled={!listo}>
            Guardar comprobante
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function MisVentas({ vendedor }: { vendedor: Vendedor }) {
  const { state } = useCrm();
  const [factura, setFactura] = useState<string | null>(null);
  const { ventas, totalVendido, comisiones } = resumenVendedor(state, vendedor.id);
  return (
    <Seccion
      titulo="Mis ventas y comisiones"
      descripcion="Solo cuentan las ventas con pago confirmado por Andrea."
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi icono={BadgeDollarSign} etiqueta="Ventas concretadas" valor={String(ventas.length)} />
        <Kpi icono={Wallet} etiqueta="Comisiones ganadas" valor={dinero(comisiones)} destacado />
        <Kpi icono={Receipt} etiqueta="Total vendido" valor={dinero(totalVendido)} nota="Sin IVA" />
        <Kpi icono={Percent} etiqueta="Tu comisión actual" valor={`${vendedor.comision}%`} />
      </div>
      {ventas.length === 0 ? (
        <Vacio>Todavía no tienes ventas concretadas.</Vacio>
      ) : (
        <div className="space-y-3">
          {ventas.map(({ lead, venta, comision }) => (
            <Panel
              key={lead.id}
              className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
            >
              <div className="min-w-0">
                <h3 className="truncate font-bold">{lead.nombre}</h3>
                <p className="text-sm text-muted-foreground">{venta.servicioNombre}</p>
                <p className="mt-1 text-sm">
                  {venta.cantidad} × {dinero(venta.precio)} = {dinero(montoVenta(venta))} · Comisión{" "}
                  {venta.comisionPct}%:{" "}
                  <span className="font-semibold text-success">{dinero(comision)}</span>
                  <span className="text-muted-foreground">
                    {" "}
                    · {fecha(venta.fechaConfirmacion ?? venta.fechaRegistro)}
                  </span>
                </p>
              </div>
              <Button variant="outline" onClick={() => setFactura(lead.id)}>
                <FileText /> Ver / Descargar factura
              </Button>
            </Panel>
          ))}
        </div>
      )}
      <FacturaDialog leadId={factura} onClose={() => setFactura(null)} />
    </Seccion>
  );
}
