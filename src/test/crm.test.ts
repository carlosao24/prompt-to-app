import { describe, expect, it } from "vitest";
import {
  autenticar,
  camposActivos,
  comisionDe,
  desglose,
  estadoInicial,
  guardarCamposEnDisco,
  leerCamposGuardados,
  metricas,
  parsearOpciones,
  reducer,
  respuestaCompletada,
  resumenVendedor,
  sanearCampos,
  siguienteVendedor,
  type CampoFormulario,
  type CrmState,
  type DatosLead,
  type Vendedor,
} from "@/lib/crm";

const v = (id: string, estado: Vendedor["estado"] = "OPERATIVO", eliminado = false): Vendedor => ({
  id,
  nombre: id,
  estado,
  comision: 10,
  eliminado,
});

const datos: DatosLead = {
  nombre: "Cliente",
  telefono: "0999999999",
  correo: "c@x.com",
  red: "Instagram",
  servicioId: "s1",
  respuestas: [],
};

const crear = (s: CrmState) =>
  reducer(s, { tipo: "CREAR_LEAD", datos, ahora: "2026-12-05T12:00:00Z" });

describe("reparto de leads", () => {
  it("rota en orden estricto 1 → 2 → 3 → 1", () => {
    const equipo = [v("1"), v("2"), v("3")];
    expect(siguienteVendedor(equipo, null)?.id).toBe("1");
    expect(siguienteVendedor(equipo, "1")?.id).toBe("2");
    expect(siguienteVendedor(equipo, "2")?.id).toBe("3");
    expect(siguienteVendedor(equipo, "3")?.id).toBe("1");
  });

  it("salta a quienes están de vacaciones o eliminados", () => {
    expect(siguienteVendedor([v("1"), v("2", "VACACIONES"), v("3")], "1")?.id).toBe("3");
    expect(siguienteVendedor([v("1"), v("2"), v("3", "OPERATIVO", true)], "2")?.id).toBe("1");
    expect(siguienteVendedor([v("1", "VACACIONES")], null)).toBeNull();
  });

  it("asigna los leads nuevos alternando entre Carlos y María mientras Luis está de vacaciones", () => {
    let s = estadoInicial(new Date("2026-12-05T12:00:00Z"));
    const asignados: (string | null)[] = [];
    for (let i = 0; i < 4; i++) {
      s = crear(s);
      asignados.push(s.leads[0]?.vendedorId ?? null);
    }
    expect(asignados).toEqual(["v1", "v2", "v1", "v2"]);
  });

  it("incluye a Luis en la rotación cuando vuelve a estar operativo", () => {
    let s = estadoInicial(new Date("2026-12-05T12:00:00Z"));
    s = reducer(s, { tipo: "CAMBIAR_ESTADO_VENDEDOR", vendedorId: "v3", estado: "OPERATIVO" });
    const asignados: (string | null)[] = [];
    for (let i = 0; i < 3; i++) {
      s = crear(s);
      asignados.push(s.leads[0]?.vendedorId ?? null);
    }
    expect(asignados).toEqual(["v3", "v1", "v2"]);
  });
});

describe("inicio de sesión del equipo", () => {
  const s = () => estadoInicial(new Date("2026-12-05T12:00:00Z"));

  it("autentica a la administradora y a cada vendedor con sus credenciales", () => {
    const base = s();
    const admin = autenticar(base.vendedores, "Andrea", "Admin2026!");
    expect(admin).toEqual({ tipo: "ADMIN", nombre: "Andrea" });
    expect(autenticar(base.vendedores, "Carlos Perez", "Vendedor123*")).toEqual({
      tipo: "VENDEDOR",
      nombre: "Carlos Pérez",
      vendedorId: "v1",
    });
    expect(autenticar(base.vendedores, "Maria Gomez", "Vendedor123*")).toMatchObject({
      vendedorId: "v2",
    });
    expect(autenticar(base.vendedores, "Luis Torres", "Vendedor123*")).toMatchObject({
      vendedorId: "v3",
    });
  });

  it("ignora mayúsculas, tildes y espacios extra en el usuario", () => {
    const base = s();
    expect(autenticar(base.vendedores, "  carlos pérez ", "Vendedor123*")).toMatchObject({
      vendedorId: "v1",
    });
    expect(autenticar(base.vendedores, "ANDREA", "Admin2026!")?.tipo).toBe("ADMIN");
  });

  it("rechaza credenciales incorrectas", () => {
    const base = s();
    expect(autenticar(base.vendedores, "Andrea", "incorrecta")).toBeNull();
    expect(autenticar(base.vendedores, "Desconocido", "Vendedor123*")).toBeNull();
    expect(autenticar(base.vendedores, "Carlos Perez", "Admin2026!")).toBeNull();
  });

  it("la sesión entra y sale del estado por acciones", () => {
    let base = s();
    expect(base.sesion).toBeNull();
    base = reducer(base, {
      tipo: "INICIAR_SESION",
      sesion: { tipo: "VENDEDOR", nombre: "Carlos Pérez", vendedorId: "v1" },
    });
    expect(base.sesion).toMatchObject({ tipo: "VENDEDOR", vendedorId: "v1" });
    base = reducer(base, { tipo: "CERRAR_SESION" });
    expect(base.sesion).toBeNull();
  });

  it("no permite iniciar sesión como un vendedor eliminado", () => {
    let base = s();
    base = reducer(base, { tipo: "ELIMINAR_VENDEDOR", vendedorId: "v1" });
    expect(autenticar(base.vendedores, "Carlos Perez", "Vendedor123*")).toBeNull();
  });
});

describe("editor del formulario público (solo administradora)", () => {
  const base = () => estadoInicial(new Date("2026-12-05T12:00:00Z"));
  const campoNuevo = {
    etiqueta: "¿En qué ciudad estás?",
    tipo: "texto" as const,
    opciones: [],
    obligatorio: true,
    activo: true,
  };

  it("agrega, actualiza y elimina campos personalizados", () => {
    let s = base();
    s = reducer(s, { tipo: "AGREGAR_CAMPO_FORM", campo: campoNuevo });
    const agregado = s.camposFormulario.find((c) => c.etiqueta === "¿En qué ciudad estás?");
    expect(agregado).toMatchObject({ obligatorio: true, activo: true });
    expect(agregado?.id).toBeTruthy();

    s = reducer(s, {
      tipo: "ACTUALIZAR_CAMPO_FORM",
      id: agregado!.id,
      campo: { ...campoNuevo, etiqueta: "¿En qué provincia estás?", activo: false },
    });
    expect(s.camposFormulario.find((c) => c.id === agregado!.id)?.etiqueta).toBe(
      "¿En qué provincia estás?",
    );
    expect(s.camposFormulario.find((c) => c.id === agregado!.id)?.activo).toBe(false);

    s = reducer(s, { tipo: "ELIMINAR_CAMPO_FORM", id: agregado!.id });
    expect(s.camposFormulario.some((c) => c.id === agregado!.id)).toBe(false);
  });

  it("no agrega un campo sin etiqueta", () => {
    const s = base();
    const sinEtiqueta = reducer(s, {
      tipo: "AGREGAR_CAMPO_FORM",
      campo: { etiqueta: "  ", tipo: "texto", opciones: [], obligatorio: false, activo: true },
    });
    expect(sinEtiqueta).toBe(s);
  });

  it("parsea opciones separadas por coma", () => {
    expect(parsearOpciones("Mañana, Tarde ,  , Noche")).toEqual(["Mañana", "Tarde", "Noche"]);
  });

  it("los campos inactivos no cuentan como visibles y un obligatorio exige respuesta", () => {
    const s = base();
    const visibles = camposActivos(s.camposFormulario);
    expect(visibles.map((c) => c.id)).toEqual(["cf1", "cf2"]);
    const horario = visibles.find((c) => c.id === "cf1");
    const objetivo = visibles.find((c) => c.id === "cf2");
    expect(horario?.obligatorio).toBe(true);
    expect(respuestaCompletada(horario!, "")).toBe(false);
    expect(respuestaCompletada(horario!, "Mañana (8:00-12:00)")).toBe(true);
    expect(objetivo?.obligatorio).toBe(false);
    expect(respuestaCompletada(objetivo!, "")).toBe(true);
    const casilla = s.camposFormulario.find((c) => c.id === "cf3");
    expect(casilla?.activo).toBe(false);
    expect(respuestaCompletada(casilla!, false)).toBe(true);
  });

  it("guarda las respuestas adicionales junto con el lead creado", () => {
    let s = base();
    s = reducer(s, {
      tipo: "CREAR_LEAD",
      datos: {
        ...datos,
        respuestas: [
          {
            etiqueta: "¿En qué horario prefieres tu asesoría?",
            tipo: "select",
            valor: "Noche (18:00-22:00)",
          },
        ],
      },
      ahora: "2026-12-05T12:00:00Z",
    });
    expect(s.leads[0]?.respuestas).toEqual([
      {
        etiqueta: "¿En qué horario prefieres tu asesoría?",
        tipo: "select",
        valor: "Noche (18:00-22:00)",
      },
    ]);
  });
});

describe("persistencia del formulario en localStorage", () => {
  it("guarda y lee la configuración de campos en un ciclo completo", () => {
    window.localStorage.clear();
    expect(leerCamposGuardados()).toBeNull();
    const campos: CampoFormulario[] = [
      {
        id: "cf9",
        etiqueta: "¿En qué ciudad estás?",
        tipo: "texto",
        opciones: [],
        obligatorio: true,
        activo: true,
      },
      {
        id: "cf10",
        etiqueta: "Horario",
        tipo: "select",
        opciones: ["Mañana", "Tarde"],
        obligatorio: false,
        activo: false,
      },
    ];
    expect(guardarCamposEnDisco(campos)).toBe(true);
    expect(leerCamposGuardados()).toEqual(campos);
    window.localStorage.clear();
  });

  it("sanea lo corrupto: descarta elementos inválidos y tipos desconocidos", () => {
    expect(sanearCampos("basura")).toBeNull();
    expect(sanearCampos({})).toBeNull();
    const mezcla = sanearCampos([
      {
        id: "a",
        etiqueta: "Válido",
        tipo: "texto",
        opciones: "no-array",
        obligatorio: "sí",
        activo: false,
      },
      { id: "", etiqueta: "Sin id", tipo: "texto", opciones: [], obligatorio: false, activo: true },
      { etiqueta: "Sin id pero ok", tipo: "texto", opciones: [], obligatorio: false, activo: true },
      {
        id: "b",
        etiqueta: "Tipo desconocido",
        tipo: "fecha",
        opciones: [],
        obligatorio: false,
        activo: true,
      },
      null,
    ]);
    expect(mezcla).toEqual([
      {
        id: "a",
        etiqueta: "Válido",
        tipo: "texto",
        opciones: [],
        obligatorio: false,
        activo: false,
      },
    ]);
  });
});

describe("factura y comisiones", () => {
  it("aplica IVA del 15%", () => {
    expect(desglose(120)).toEqual({ subtotal: 120, iva: 18, total: 138 });
  });

  it("calcula la comisión con el porcentaje del vendedor", () => {
    expect(comisionDe(120, 15)).toBe(18);
    expect(comisionDe(45, 12)).toBe(5.4);
  });

  it("la venta pasa a POR_VERIFICAR y solo suma comisión cuando la dueña confirma el pago", () => {
    let s = estadoInicial(new Date("2026-12-05T12:00:00Z"));
    const antes = resumenVendedor(s, "v2").comisiones;
    s = reducer(s, {
      tipo: "REGISTRAR_VENTA",
      leadId: "l2",
      servicioId: "s2",
      cantidad: 1,
      cedula: "0102998847",
      voucherUrl: "x",
      ahora: "2026-12-05T12:00:00Z",
    });
    expect(s.leads.find((l) => l.id === "l2")?.estado).toBe("POR_VERIFICAR");
    expect(resumenVendedor(s, "v2").comisiones).toBe(antes);

    s = reducer(s, { tipo: "CONFIRMAR_PAGO", leadId: "l2", ahora: "2026-12-05T13:00:00Z" });
    const lead = s.leads.find((l) => l.id === "l2");
    expect(lead?.estado).toBe("VENTA_CONCRETADA");
    expect(lead?.venta?.numeroFactura).toBe("001-001-000000003");
    expect(resumenVendedor(s, "v2").comisiones).toBe(antes + 18);
  });
});

describe("cupos, cédula y no procedió", () => {
  const ahora = "2026-12-05T12:00:00Z";
  const base = () => estadoInicial(new Date(ahora));
  const venta = {
    tipo: "REGISTRAR_VENTA",
    leadId: "l2",
    servicioId: "s2",
    cantidad: 3,
    cedula: "1790045218001",
    voucherUrl: "x",
    ahora,
  } as const;

  it("calcula subtotal, IVA y total por cantidad de cupos", () => {
    expect(desglose(120, 3)).toEqual({ subtotal: 360, iva: 54, total: 414 });
  });

  it("la comisión y las métricas usan el subtotal de todos los cupos", () => {
    let s = base();
    const antes = resumenVendedor(s, "v2");
    const ingresos = metricas(s, new Date(ahora)).ingresosMes;
    s = reducer(s, venta);
    s = reducer(s, { tipo: "CONFIRMAR_PAGO", leadId: "l2", ahora });
    const lead = s.leads.find((l) => l.id === "l2");
    expect(lead?.venta?.cantidad).toBe(3);
    expect(lead?.venta?.cedula).toBe("1790045218001");
    // María gana 15% de 3 × 120 = 54
    expect(resumenVendedor(s, "v2").comisiones).toBe(antes.comisiones + 54);
    expect(resumenVendedor(s, "v2").totalVendido).toBe(antes.totalVendido + 360);
    expect(metricas(s, new Date(ahora)).ingresosMes).toBe(ingresos + 360);
  });

  it("no envía la venta a verificación sin cédula/RUC válido, sin comprobante o sin cantidad válida", () => {
    const s = base();
    expect(reducer(s, { ...venta, cedula: "" })).toBe(s);
    expect(reducer(s, { ...venta, cedula: "123" })).toBe(s);
    expect(reducer(s, { ...venta, voucherUrl: "" })).toBe(s);
    expect(reducer(s, { ...venta, cantidad: 0 })).toBe(s);
    expect(reducer(s, { ...venta, cantidad: 1.5 })).toBe(s);
  });

  it("No procedió cambia el estado del lead y deja de contarlo como activo", () => {
    let s = base();
    const activos = metricas(s, new Date(ahora)).leadsActivos;
    s = reducer(s, { tipo: "NO_PROCEDIO", leadId: "l1" });
    expect(s.leads.find((l) => l.id === "l1")?.estado).toBe("NO_PROCEDIO");
    expect(s.leads.find((l) => l.id === "l1")?.vendedorId).toBe("v1");
    const m = metricas(s, new Date(ahora));
    expect(m.leadsActivos).toBe(activos - 1);
    expect(m.noProcedieron).toBe(1);
  });

  it("No procedió no aplica a leads con venta registrada o concretada", () => {
    const s = base();
    expect(
      reducer(s, { tipo: "NO_PROCEDIO", leadId: "l3" }).leads.find((l) => l.id === "l3")?.estado,
    ).toBe("POR_VERIFICAR");
    expect(
      reducer(s, { tipo: "NO_PROCEDIO", leadId: "l5" }).leads.find((l) => l.id === "l5")?.estado,
    ).toBe("VENTA_CONCRETADA");
  });
});
