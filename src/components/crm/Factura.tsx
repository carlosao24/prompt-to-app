import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { GraduationCap, Mail, Printer } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EMPRESA, IVA, desglose, type Lead, type Venta } from "@/lib/crm";
import { dinero, fecha } from "./shared";
import { useCrm } from "./store";

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <p className="text-sm">
      <span className="text-muted-foreground">{etiqueta}: </span>
      <span className="font-medium break-words">{valor}</span>
    </p>
  );
}

function DocumentoFactura({ lead, venta, vendedor }: { lead: Lead; venta: Venta; vendedor: string }) {
  const { subtotal, iva, total } = desglose(venta.precio, venta.cantidad);
  return (
    <article className="bg-card text-card-foreground">
      <header className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] print:grid-cols-[minmax(0,1fr)_auto]">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <GraduationCap className="size-6" />
            </span>
            <div className="min-w-0">
              <p className="font-display text-xl font-bold">{EMPRESA.razonSocial}</p>
              <p className="text-xs text-muted-foreground">Servicios educativos y asesorías online</p>
            </div>
          </div>
          <div className="mt-3 space-y-0.5 text-sm text-muted-foreground">
            <p>{EMPRESA.correo} · {EMPRESA.telefono}</p>
            <p>{EMPRESA.web}</p>
            <p>{EMPRESA.redes} ({EMPRESA.redesDetalle})</p>
          </div>
        </div>
        <div className="rounded-xl border-2 border-primary p-3 text-sm sm:min-w-56">
          <p><span className="text-muted-foreground">R.U.C.: </span><span className="font-semibold">{EMPRESA.ruc}</span></p>
          <p className="mt-1 font-display text-lg font-bold tracking-wide text-primary">FACTURA</p>
          <p className="font-semibold tabular-nums">No. {venta.numeroFactura}</p>
          <p className="mt-1 text-xs text-muted-foreground">Ambiente: DEMOSTRACIÓN</p>
          <p className="text-xs text-muted-foreground">Emisión: NORMAL</p>
        </div>
      </header>

      <div className="mt-5 grid gap-4 rounded-xl bg-muted p-4 sm:grid-cols-2 print:grid-cols-2">
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">Cliente</p>
          <Dato etiqueta="Nombre" valor={lead.nombre} />
          <Dato etiqueta="Cédula/RUC" valor={venta.cedula} />
          <Dato etiqueta="Teléfono" valor={lead.telefono} />
          <Dato etiqueta="Correo" valor={lead.correo} />
        </div>
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">Gestión</p>
          <Dato etiqueta="Vendedor asignado" valor={vendedor} />
          <Dato etiqueta="Fecha de emisión" valor={fecha(venta.fechaConfirmacion ?? venta.fechaRegistro)} />
          <Dato etiqueta="Forma de pago" valor="Transferencia bancaria" />
        </div>
      </div>

      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-96 text-sm">
          <thead>
            <tr className="bg-primary text-left text-primary-foreground">
              <th className="rounded-l-lg px-3 py-2 font-semibold">Cant.</th>
              <th className="px-3 py-2 font-semibold">Servicio adquirido</th>
              <th className="px-3 py-2 text-right font-semibold">P. unitario</th>
              <th className="rounded-r-lg px-3 py-2 text-right font-semibold">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b">
              <td className="px-3 py-3 tabular-nums">{venta.cantidad}</td>
              <td className="px-3 py-3 font-medium">{venta.servicioNombre}</td>
              <td className="px-3 py-3 text-right tabular-nums">{dinero(venta.precio)}</td>
              <td className="px-3 py-3 text-right tabular-nums">{dinero(subtotal)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <dl className="mt-4 ml-auto w-full max-w-xs space-y-1.5 text-sm">
        <div className="flex justify-between px-3"><dt className="text-muted-foreground">Subtotal</dt><dd className="tabular-nums">{dinero(subtotal)}</dd></div>
        <div className="flex justify-between px-3"><dt className="text-muted-foreground">IVA ({Math.round(IVA * 100)}%)</dt><dd className="tabular-nums">{dinero(iva)}</dd></div>
        <div className="flex justify-between rounded-lg bg-primary px-3 py-2 font-display text-base font-bold text-primary-foreground">
          <dt>Total a pagar</dt><dd className="tabular-nums">{dinero(total)}</dd>
        </div>
      </dl>

      <p className="mt-6 border-t pt-3 text-center text-xs text-muted-foreground">
        Factura de demostración · Documento sin validez tributaria ante el SRI.
      </p>
    </article>
  );
}

export function FacturaDialog({ leadId, onClose }: { leadId: string | null; onClose: () => void }) {
  const { state } = useCrm();
  // El portal solo puede montarse en el navegador; en SSR document.body no existe.
  const [montado, setMontado] = useState(false);
  useEffect(() => setMontado(true), []);
  const lead = state.leads.find((l) => l.id === leadId);
  const venta = lead?.estado === "VENTA_CONCRETADA" ? lead.venta : null;
  if (!lead || !venta) return null;
  const vendedor = state.vendedores.find((v) => v.id === lead.vendedorId)?.nombre ?? "Sin asignar";
  const documento = <DocumentoFactura lead={lead} venta={venta} vendedor={vendedor} />;

  const imprimir = () => {
    if (typeof window !== "undefined" && typeof window.print === "function") {
      window.print();
    } else {
      toast.error("La impresión solo está disponible en el navegador.");
    }
  };

  return (
    <>
      <Dialog open onOpenChange={(abierto) => !abierto && onClose()}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Factura {venta.numeroFactura}</DialogTitle>
            <DialogDescription>Vista previa lista para imprimir o guardar como PDF.</DialogDescription>
          </DialogHeader>
          <div className="rounded-xl border bg-card p-4 sm:p-6">{documento}</div>
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              onClick={() => toast.success(`Factura enviada a ${lead.correo}`, { description: "Envío simulado para la demostración." })}
            >
              <Mail /> Enviar por correo
            </Button>
            <Button onClick={imprimir}>
              <Printer /> Descargar PDF / Imprimir
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      {montado ? createPortal(<div className="print-root hidden print:block">{documento}</div>, document.body) : null}
    </>
  );
}
