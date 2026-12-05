import { useState, type FormEvent } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { REDES, cedulaValida, siguienteVendedor, type Red } from "@/lib/crm";
import { GrillaServicios, Panel } from "./shared";
import { useCrm } from "./store";

const VACIO = { nombre: "", cedula: "", telefono: "", correo: "" };

export function FormularioPublico() {
  const { state, dispatch } = useCrm();
  const [campos, setCampos] = useState(VACIO);
  const [red, setRed] = useState<Red>("Instagram");
  const [servicioId, setServicioId] = useState(state.servicios[0]?.id ?? "");
  const [error, setError] = useState("");
  const [asignacion, setAsignacion] = useState<{ cliente: string; vendedor: string | null } | null>(null);

  const cambiar = (campo: keyof typeof VACIO) => (e: { target: { value: string } }) =>
    setCampos((c) => ({ ...c, [campo]: e.target.value }));

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const nombre = campos.nombre.trim();
    const cedula = campos.cedula.trim();
    if (!nombre || !campos.telefono.trim() || !campos.correo.trim()) return setError("Completa todos los campos.");
    if (!cedulaValida(cedula)) return setError("La cédula debe tener 10 dígitos o el RUC 13 dígitos.");
    if (!/^\S+@\S+\.\S+$/.test(campos.correo.trim())) return setError("Revisa el correo electrónico.");
    if (!state.servicios.some((s) => s.id === servicioId)) return setError("Elige un servicio de interés.");

    const vendedor = siguienteVendedor(state.vendedores, state.ultimoVendedorId);
    dispatch({
      tipo: "CREAR_LEAD",
      datos: { nombre, cedula, telefono: campos.telefono.trim(), correo: campos.correo.trim(), red, servicioId },
      ahora: new Date().toISOString(),
    });
    setAsignacion({ cliente: nombre, vendedor: vendedor ? vendedor.nombre : null });
    if (vendedor) toast.success(`Lead asignado a ${vendedor.nombre}`);
    else toast.warning("Lead guardado sin asignar: no hay vendedores operativos");
    setCampos(VACIO);
    setError("");
  };

  return (
    <div className="space-y-5">
      <div className="rounded-3xl bg-primary p-5 text-primary-foreground sm:p-8">
        <p className="inline-flex rounded-full bg-highlight px-3 py-1 text-xs font-bold text-highlight-foreground">
          Cupos limitados este mes
        </p>
        <h2 className="mt-3 max-w-2xl text-2xl font-extrabold sm:text-4xl">
          Impulsa tus estudios con una asesoría hecha a tu medida
        </h2>
        <p className="mt-2 max-w-xl text-sm opacity-85 sm:text-base">
          Déjanos tus datos y una persona de nuestro equipo te escribirá por WhatsApp.
        </p>
      </div>

      {asignacion ? (
        <div role="alert" className="flex items-start gap-3 rounded-2xl border border-success/40 bg-success/10 p-4">
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" />
          <div className="min-w-0 text-sm">
            <p className="font-semibold">¡Gracias, {asignacion.cliente}! Recibimos tu solicitud.</p>
            <p className="text-muted-foreground">
              {asignacion.vendedor
                ? `Lead asignado automáticamente a ${asignacion.vendedor}.`
                : "No hay vendedores operativos: el lead quedó sin asignar."}
            </p>
          </div>
        </div>
      ) : null}

      <form onSubmit={enviar} noValidate className="space-y-5">
        <Panel>
          <h3 className="text-lg font-bold">1. Elige el servicio que te interesa</h3>
          <div className="mt-3">
            <GrillaServicios servicios={state.servicios} seleccionado={servicioId} onSeleccionar={setServicioId} />
          </div>
        </Panel>

        <Panel>
          <h3 className="text-lg font-bold">2. Tus datos</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="nombre">Nombre completo</Label>
              <Input id="nombre" value={campos.nombre} onChange={cambiar("nombre")} autoComplete="name" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cedula">Cédula / RUC</Label>
              <Input id="cedula" inputMode="numeric" value={campos.cedula} onChange={cambiar("cedula")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="telefono">Teléfono (WhatsApp)</Label>
              <Input id="telefono" type="tel" value={campos.telefono} onChange={cambiar("telefono")} placeholder="+593 9..." />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="correo">Correo electrónico</Label>
              <Input id="correo" type="email" value={campos.correo} onChange={cambiar("correo")} autoComplete="email" />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="red">¿Desde qué red social nos viste?</Label>
              <select
                id="red"
                value={red}
                onChange={(e) => setRed(e.target.value as Red)}
                className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-hidden"
              >
                {REDES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
          </div>
          {error ? <p role="alert" className="mt-3 text-sm font-medium text-destructive">{error}</p> : null}
          <Button type="submit" size="lg" className="mt-5 w-full sm:w-auto">
            <Send /> Quiero que me contacten
          </Button>
        </Panel>
      </form>
    </div>
  );
}
