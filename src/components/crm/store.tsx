import { createContext, useContext, useReducer, type Dispatch, type ReactNode } from "react";
import { estadoInicial, reducer, type Accion, type CrmState } from "@/lib/crm";

const CrmContext = createContext<{ state: CrmState; dispatch: Dispatch<Accion> } | null>(null);

export function CrmProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => estadoInicial(new Date()));
  return <CrmContext.Provider value={{ state, dispatch }}>{children}</CrmContext.Provider>;
}

export function useCrm() {
  const ctx = useContext(CrmContext);
  if (!ctx) throw new Error("useCrm debe usarse dentro de CrmProvider");
  return ctx;
}
