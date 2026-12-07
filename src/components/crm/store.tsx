import { createContext, useContext, useReducer, type Dispatch, type ReactNode } from "react";
import { estadoInicial, leerCamposGuardados, reducer, type Accion, type CrmState } from "@/lib/crm";

const CrmContext = createContext<{ state: CrmState; dispatch: Dispatch<Accion> } | null>(null);

/** Estado inicial: usa la configuración del formulario guardada en localStorage si existe. */
function crearEstadoInicial(): CrmState {
  const base = estadoInicial(new Date());
  const guardados = leerCamposGuardados();
  return guardados ? { ...base, camposFormulario: guardados } : base;
}

export function CrmProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, crearEstadoInicial);
  return <CrmContext.Provider value={{ state, dispatch }}>{children}</CrmContext.Provider>;
}

export function useCrm() {
  const ctx = useContext(CrmContext);
  if (!ctx) throw new Error("useCrm debe usarse dentro de CrmProvider");
  return ctx;
}
