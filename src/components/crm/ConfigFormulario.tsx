import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  CheckCircle2,
  Eye,
  ExternalLink,
  ListChecks,
  Lock,
  Plus,
  Save,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  camposActivos,
  guardarCamposEnDisco,
  leerCamposGuardados,
  parsearOpciones,
  type CampoFormulario,
  type TipoCampo,
} from "@/lib/crm";
import { Panel, Seccion, Vacio } from "./shared";
import { useCrm } from "./store";

const TIPOS: { valor: TipoCampo; etiqueta: string; ayuda: string }[] = [
  { valor: "texto", etiqueta: "Texto corto", ayuda: "Una línea" },
  { valor: "textarea", etiqueta: "Texto largo", ayuda: "Contexto o detalle" },
  { valor: "select", etiqueta: "Opciones", ayuda: "Lista desplegable" },
  { valor: "checkbox", etiqueta: "Casilla", ayuda: "Sí / No" },
];

/** Campos base de contacto: siempre presentes, no configurables. */
const CAMPOS_BASE = [
  "Nombre completo",
  "Teléfono (WhatsApp)",
  "Correo electrónico",
  "Red social de origen",
  "Servicio de interés",
];

export function ConfigFormulario() {
  const { state } = useCrm();
  // Copia guardada en localStorage: los cambios en el editor quedan "sin guardar" hasta pulsar Guardar.
  const [guardados, setGuardados] = useState<CampoFormulario[]>(
    () => leerCamposGuardados() ?? state.camposFormulario,
  );
  const sucio = JSON.stringify(state.camposFormulario) !== JSON.stringify(guardados);

  const guardar = () => {
    if (guardarCamposEnDisco(state.camposFormulario)) {
      setGuardados(state.camposFormulario);
      toast.success("Cambios del formulario guardados", {
        description: "Quedaron en este navegador y persisten al recargar la página.",
      });
    } else {
      toast.error("No se pudo guardar la configuración en este navegador.");
    }
  };

  return (
    <Seccion
      titulo="Configurar formulario de clientes"
      descripcion="Agrega, edita, oculta o elimina preguntas adicionales. Guarda los cambios para que persistan al recargar."
      accion={
        <div className="flex flex-wrap items-center gap-2">
          {sucio ? (
            <span className="flex items-center gap-1.5 rounded-full bg-warning/15 px-3 py-1.5 text-xs font-semibold text-warning">
              <TriangleAlert className="size-3.5" /> Cambios sin guardar
            </span>
          ) : (
            <span className="flex items-center gap-1.5 rounded-full bg-success/12 px-3 py-1.5 text-xs font-semibold text-success">
              <CheckCircle2 className="size-3.5" /> Guardado
            </span>
          )}
          <Link
            to="/"
            search={{ rol: "publico", tab: "" }}
            className="flex h-10 items-center gap-2 rounded-xl border border-input bg-card px-3 text-sm font-medium transition hover:bg-accent"
          >
            <ExternalLink className="size-4" /> Ver formulario público
          </Link>
          <Button onClick={guardar} disabled={!sucio} size="lg">
            <Save /> Guardar cambios del formulario
          </Button>
        </div>
      }
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <h3 className="flex items-center gap-2 text-lg font-bold">
            <Lock className="size-4.5 text-muted-foreground" /> Campos base (siempre visibles)
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Los datos de contacto indispensables no se pueden quitar para que ningún lead llegue sin
            forma de contactarlo.
          </p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {CAMPOS_BASE.map((c) => (
              <li
                key={c}
                className="flex items-center gap-2 rounded-xl border bg-muted/40 px-3 py-2 text-sm font-medium"
              >
                <ListChecks className="size-4 shrink-0 text-primary" /> {c}
              </li>
            ))}
          </ul>
        </Panel>
        <Panel>
          <h3 className="text-lg font-bold">Vista previa (cliente)</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Así se ven hoy las preguntas adicionales en el formulario público.
          </p>
          <div className="mt-3 space-y-3">
            {camposActivos(state.camposFormulario).length === 0 ? (
              <Vacio>Sin preguntas adicionales: el formulario solo pide los datos base.</Vacio>
            ) : (
              camposActivos(state.camposFormulario).map((c) => (
                <div key={c.id} className="space-y-1.5">
                  <p className="text-sm font-semibold">
                    {c.etiqueta}
                    {c.obligatorio ? <span className="ml-1 text-destructive">*</span> : null}
                  </p>
                  {c.tipo === "texto" ? (
                    <Input readOnly placeholder="El cliente escribirá aquí…" />
                  ) : c.tipo === "textarea" ? (
                    <Textarea readOnly rows={2} placeholder="El cliente escribirá aquí…" />
                  ) : c.tipo === "select" ? (
                    <select
                      disabled
                      className="h-10 w-full rounded-md border border-input bg-muted/60 px-3 text-sm text-muted-foreground"
                    >
                      <option>Elige una opción…</option>
                      {c.opciones.map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </select>
                  ) : (
                    <label className="flex items-center gap-2.5 rounded-xl border bg-muted/40 px-3 py-2.5 text-sm text-muted-foreground">
                      <input type="checkbox" disabled className="size-4.5" /> Sí
                    </label>
                  )}
                </div>
              ))
            )}
          </div>
        </Panel>
      </div>

      <Panel>
        <h3 className="text-lg font-bold">Preguntas adicionales</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Activa o desactiva una pregunta sin borrarla, edítala en línea o elimínala del formulario.
        </p>
        <div className="mt-4 space-y-3">
          {state.camposFormulario.length === 0 ? (
            <Vacio>Todavía no has agregado preguntas adicionales.</Vacio>
          ) : (
            state.camposFormulario.map((campo) => <FilaCampo key={campo.id} campo={campo} />)
          )}
        </div>
      </Panel>

      <AgregarCampo />
    </Seccion>
  );
}

function FilaCampo({ campo }: { campo: CampoFormulario }) {
  const { dispatch } = useCrm();
  const actualizar = (cambios: Partial<CampoFormulario>) =>
    dispatch({
      tipo: "ACTUALIZAR_CAMPO_FORM",
      id: campo.id,
      campo: { ...campo, ...cambios },
    });

  return (
    <div
      className={cn(
        "grid gap-3 rounded-2xl border p-4 md:grid-cols-[minmax(0,1.4fr)_8rem_minmax(0,1fr)_auto_auto_auto] md:items-center",
        campo.activo ? "bg-card" : "bg-muted/40 opacity-75",
      )}
    >
      <div className="space-y-1.5">
        <Label htmlFor={`etq-${campo.id}`}>Pregunta / etiqueta</Label>
        <Input
          id={`etq-${campo.id}`}
          value={campo.etiqueta}
          onChange={(e) => actualizar({ etiqueta: e.target.value })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`tipo-${campo.id}`}>Tipo</Label>
        <select
          id={`tipo-${campo.id}`}
          value={campo.tipo}
          onChange={(e) => actualizar({ tipo: e.target.value as TipoCampo })}
          className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
        >
          {TIPOS.map((t) => (
            <option key={t.valor} value={t.valor}>
              {t.etiqueta}
            </option>
          ))}
        </select>
      </div>
      {campo.tipo === "select" ? (
        <div className="space-y-1.5">
          <Label htmlFor={`ops-${campo.id}`}>Opciones (coma)</Label>
          <Input
            id={`ops-${campo.id}`}
            placeholder="Mañana, Tarde, Noche"
            value={campo.opciones.join(", ")}
            onChange={(e) => actualizar({ opciones: parsearOpciones(e.target.value) })}
          />
        </div>
      ) : (
        <p className="self-center text-xs text-muted-foreground md:pl-1">
          {TIPOS.find((t) => t.valor === campo.tipo)?.ayuda}
        </p>
      )}
      <label className="flex items-center gap-2 text-sm">
        <Switch
          checked={campo.obligatorio}
          aria-label={`Obligatorio: ${campo.etiqueta}`}
          onCheckedChange={(obligatorio) => actualizar({ obligatorio })}
        />
        Obligatorio
      </label>
      <label className="flex items-center gap-2 text-sm">
        <Switch
          checked={campo.activo}
          aria-label={`Visible: ${campo.etiqueta}`}
          onCheckedChange={(activo) => {
            actualizar({ activo });
            toast[activo ? "success" : "info"](
              `"${campo.etiqueta}" ${activo ? "visible" : "oculta"} en el formulario`,
            );
          }}
        />
        Visible
      </label>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Eliminar ${campo.etiqueta}`}
        className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
        onClick={() => {
          if (window.confirm(`¿Eliminar la pregunta "${campo.etiqueta}" del formulario?`)) {
            dispatch({ tipo: "ELIMINAR_CAMPO_FORM", id: campo.id });
            toast.success("Pregunta eliminada");
          }
        }}
      >
        <Trash2 />
      </Button>
    </div>
  );
}

function AgregarCampo() {
  const { dispatch } = useCrm();
  const [etiqueta, setEtiqueta] = useState("");
  const [tipo, setTipo] = useState<TipoCampo>("texto");
  const [opciones, setOpciones] = useState("");
  const [obligatorio, setObligatorio] = useState(false);

  const agregar = (e: FormEvent) => {
    e.preventDefault();
    if (!etiqueta.trim()) {
      toast.error("Escribe la pregunta o etiqueta del campo.");
      return;
    }
    if (tipo === "select" && parsearOpciones(opciones).length < 2) {
      toast.error("Para el tipo opciones escribe al menos 2 opciones separadas por coma.");
      return;
    }
    dispatch({
      tipo: "AGREGAR_CAMPO_FORM",
      campo: {
        etiqueta: etiqueta.trim(),
        tipo,
        opciones: tipo === "select" ? parsearOpciones(opciones) : [],
        obligatorio,
        activo: true,
      },
    });
    toast.success("Pregunta agregada al formulario", { description: "Ya la ven los clientes." });
    setEtiqueta("");
    setOpciones("");
    setObligatorio(false);
  };

  return (
    <Panel>
      <h3 className="flex items-center gap-2 text-lg font-bold">
        <Plus className="size-4.5" /> Agregar pregunta al formulario
      </h3>
      <form
        onSubmit={agregar}
        className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1.4fr)_8rem_minmax(0,1fr)_auto_auto] lg:items-end"
      >
        <div className="space-y-1.5">
          <Label htmlFor="nuevo-campo">Pregunta / etiqueta</Label>
          <Input
            id="nuevo-campo"
            value={etiqueta}
            onChange={(e) => setEtiqueta(e.target.value)}
            placeholder="¿En qué horario prefieres tu clase en Zoom?"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="nuevo-tipo">Tipo</Label>
          <select
            id="nuevo-tipo"
            value={tipo}
            onChange={(e) => setTipo(e.target.value as TipoCampo)}
            className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
          >
            {TIPOS.map((t) => (
              <option key={t.valor} value={t.valor}>
                {t.etiqueta}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="nuevo-opciones">Opciones separadas por coma</Label>
          <Input
            id="nuevo-opciones"
            value={opciones}
            onChange={(e) => setOpciones(e.target.value)}
            placeholder="Mañana, Tarde, Noche"
            disabled={tipo !== "select"}
          />
        </div>
        <label className="flex h-10 items-center gap-2 text-sm">
          <Switch
            checked={obligatorio}
            onCheckedChange={setObligatorio}
            aria-label="Campo obligatorio"
          />
          Obligatorio
        </label>
        <Button type="submit">
          <Plus /> Agregar
        </Button>
      </form>
      <p className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
        <Eye className="mt-0.5 size-3.5 shrink-0" />
        Los cambios se reflejan de inmediato en el formulario público y las respuestas se guardan
        con los datos del lead.
      </p>
    </Panel>
  );
}
