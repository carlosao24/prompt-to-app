// Reglas de negocio del CRM (puras, sin React): reparto de leads, factura, comisiones y métricas.

export const IVA = 0.15;

export const EMPRESA = {
  razonSocial: "Andrea Educatips",
  ruc: "1793204589001",
  correo: "contacto@andreaeducatips.com",
  telefono: "+593 99 845 2130",
  redes: "@andreaeducatips",
  redesDetalle: "Instagram · Facebook · TikTok · X",
  web: "https://www.andreaeducatips.com/",
} as const;

export const REDES = ["Instagram", "Facebook", "TikTok", "X"] as const;
export type Red = (typeof REDES)[number];

export const ESTADOS_LEAD = [
  "NUEVO",
  "GESTIONANDO",
  "POR_VERIFICAR",
  "VENTA_CONCRETADA",
  "NO_PROCEDIO",
] as const;
export type EstadoLead = (typeof ESTADOS_LEAD)[number];

export type EstadoVendedor = "OPERATIVO" | "VACACIONES";

export interface Vendedor {
  id: string;
  nombre: string;
  estado: EstadoVendedor;
  comision: number;
  eliminado: boolean;
}

/** Usuarios del equipo interno con acceso al panel (datos quemados para la demo). */
export interface Credencial {
  nombre: string;
  contrasena: string;
  rol: "ADMIN" | "VENDEDOR";
  /** Vendedor al que corresponde la credencia (solo rol VENDEDOR). */
  vendedorId: string | null;
}

export const CREDENCIALES: Credencial[] = [
  { nombre: "Andrea", contrasena: "Admin2026!", rol: "ADMIN", vendedorId: null },
  { nombre: "Carlos Perez", contrasena: "Vendedor123*", rol: "VENDEDOR", vendedorId: "v1" },
  { nombre: "Maria Gomez", contrasena: "Vendedor123*", rol: "VENDEDOR", vendedorId: "v2" },
  { nombre: "Luis Torres", contrasena: "Vendedor123*", rol: "VENDEDOR", vendedorId: "v3" },
];

export type Sesion =
  { tipo: "ADMIN"; nombre: string } | { tipo: "VENDEDOR"; nombre: string; vendedorId: string };

const normalizar = (valor: string) =>
  valor
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ");

/** Valida credenciales contra los usuarios quemados; ignora mayúsculas, tildes y espacios extra. */
export function autenticar(
  vendedores: Vendedor[],
  nombre: string,
  contrasena: string,
): Sesion | null {
  const usuario = normalizar(nombre);
  const cred = CREDENCIALES.find((c) => normalizar(c.nombre) === usuario);
  if (!cred || cred.contrasena !== contrasena) return null;
  if (cred.rol === "ADMIN") return { tipo: "ADMIN", nombre: "Andrea" };
  const vendedor = vendedores.find((v) => v.id === cred.vendedorId && !v.eliminado);
  if (!vendedor) return null;
  return { tipo: "VENDEDOR", nombre: vendedor.nombre, vendedorId: vendedor.id };
}

export interface Servicio {
  id: string;
  nombre: string;
  precio: number;
  datoAdicional: string;
}

export interface Venta {
  servicioNombre: string;
  /** Precio unitario sin IVA. */
  precio: number;
  /** Cupos del mismo servicio. */
  cantidad: number;
  cedula: string;
  voucherUrl: string;
  fechaRegistro: string;
  fechaConfirmacion: string | null;
  comisionPct: number | null;
  numeroFactura: string | null;
}

/** Campo personalizado que la administradora agrega al formulario público. */
export type TipoCampo = "texto" | "textarea" | "select" | "checkbox";

export interface CampoFormulario {
  id: string;
  etiqueta: string;
  tipo: TipoCampo;
  /** Opciones separadas por coma para el tipo select. */
  opciones: string[];
  obligatorio: boolean;
  /** Inactivo: la administradora lo oculta del formulario sin borrarlo. */
  activo: boolean;
}

/** Respuesta de un cliente a un campo personalizado, guardada junto al lead. */
export interface RespuestaCampo {
  etiqueta: string;
  tipo: TipoCampo;
  valor: string | boolean;
}

export interface Lead {
  id: string;
  nombre: string;
  telefono: string;
  correo: string;
  red: Red;
  servicioId: string;
  vendedorId: string | null;
  estado: EstadoLead;
  fechaCreacion: string;
  venta: Venta | null;
  respuestas: RespuestaCampo[];
}

export interface CrmState {
  sesion: Sesion | null;
  vendedores: Vendedor[];
  servicios: Servicio[];
  /** Campos adicionales del formulario público (solo los edita la administradora). */
  camposFormulario: CampoFormulario[];
  leads: Lead[];
  ultimoVendedorId: string | null;
  siguienteId: number;
  siguienteFactura: number;
}

export interface DatosLead {
  nombre: string;
  telefono: string;
  correo: string;
  red: Red;
  servicioId: string;
  respuestas: RespuestaCampo[];
}

export type Accion =
  | { tipo: "INICIAR_SESION"; sesion: Sesion }
  | { tipo: "CERRAR_SESION" }
  | { tipo: "CREAR_LEAD"; datos: DatosLead; ahora: string }
  | { tipo: "CONTACTAR"; leadId: string }
  | { tipo: "NO_PROCEDIO"; leadId: string }
  | {
      tipo: "REGISTRAR_VENTA";
      leadId: string;
      servicioId: string;
      cantidad: number;
      cedula: string;
      voucherUrl: string;
      ahora: string;
    }
  | { tipo: "CONFIRMAR_PAGO"; leadId: string; ahora: string }
  | { tipo: "CAMBIAR_ESTADO_VENDEDOR"; vendedorId: string; estado: EstadoVendedor }
  | { tipo: "EDITAR_COMISION"; vendedorId: string; comision: number }
  | { tipo: "AGREGAR_VENDEDOR"; nombre: string; comision: number }
  | { tipo: "ELIMINAR_VENDEDOR"; vendedorId: string }
  | { tipo: "AGREGAR_SERVICIO"; nombre: string; precio: number; datoAdicional: string }
  | { tipo: "ELIMINAR_SERVICIO"; servicioId: string }
  | { tipo: "AGREGAR_CAMPO_FORM"; campo: Omit<CampoFormulario, "id"> }
  | { tipo: "ACTUALIZAR_CAMPO_FORM"; id: string; campo: Omit<CampoFormulario, "id"> }
  | { tipo: "ELIMINAR_CAMPO_FORM"; id: string };

const redondear = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** Siguiente vendedor OPERATIVO en orden rotativo, después del último que recibió un lead. */
export function siguienteVendedor(
  vendedores: Vendedor[],
  ultimoId: string | null,
): Vendedor | null {
  const n = vendedores.length;
  const inicio = ultimoId === null ? -1 : vendedores.findIndex((v) => v.id === ultimoId);
  for (let paso = 1; paso <= n; paso++) {
    const v = vendedores[(inicio + paso) % n];
    if (v && v.estado === "OPERATIVO" && !v.eliminado) return v;
  }
  return null;
}

export const CUPOS_MAX = 500;

export function cantidadValida(cantidad: number) {
  return Number.isInteger(cantidad) && cantidad >= 1 && cantidad <= CUPOS_MAX;
}

/** Monto base de una venta (sin IVA): precio unitario por cantidad de cupos. */
export function montoVenta(venta: Pick<Venta, "precio" | "cantidad">) {
  return redondear(venta.precio * venta.cantidad);
}

export function desglose(precioUnitario: number, cantidad = 1) {
  const subtotal = redondear(precioUnitario * cantidad);
  const iva = redondear(subtotal * IVA);
  return { subtotal, iva, total: redondear(subtotal + iva) };
}

/** La comisión se calcula sobre el subtotal de la venta (sin IVA). */
export function comisionDe(precio: number, porcentaje: number) {
  return redondear((precio * porcentaje) / 100);
}

export function numeroFactura(secuencial: number) {
  return `001-001-${String(secuencial).padStart(9, "0")}`;
}

export function cedulaValida(valor: string) {
  return /^(\d{10}|\d{13})$/.test(valor.trim());
}

export function limitarComision(valor: number) {
  return Math.min(100, Math.max(0, redondear(valor)));
}

/** Un lead abierto sigue en la bandeja de trabajo del vendedor sin venta registrada. */
export function estaAbierto(estado: EstadoLead) {
  return estado === "NUEVO" || estado === "GESTIONANDO";
}

/** Campos adicionales visibles en el formulario público. */
export const camposActivos = (campos: CampoFormulario[]) => campos.filter((c) => c.activo);

/** Clave bajo la que se guarda la configuración del formulario público. */
export const CLAVE_FORMULARIO = "andrea_educatips_form_config_v1";

const TIPOS_VALIDOS: TipoCampo[] = ["texto", "textarea", "select", "checkbox"];

/** Valida y normaliza lo leído de localStorage; devuelve null si no es utilizable. */
export function sanearCampos(datos: unknown): CampoFormulario[] | null {
  if (!Array.isArray(datos)) return null;
  const campos = datos
    .map((d): CampoFormulario | null => {
      if (typeof d !== "object" || d === null) return null;
      const c = d as Record<string, unknown>;
      if (typeof c["id"] !== "string" || !c["id"]) return null;
      if (typeof c["etiqueta"] !== "string" || !c["etiqueta"].trim()) return null;
      if (typeof c["tipo"] !== "string" || !TIPOS_VALIDOS.includes(c["tipo"] as TipoCampo))
        return null;
      const opciones = c["opciones"];
      return {
        id: c["id"],
        etiqueta: c["etiqueta"],
        tipo: c["tipo"] as TipoCampo,
        opciones: Array.isArray(opciones)
          ? opciones.filter((o): o is string => typeof o === "string")
          : [],
        obligatorio: c["obligatorio"] === true,
        activo: c["activo"] !== false,
      };
    })
    .filter((c): c is CampoFormulario => c !== null);
  return campos;
}

/** Lee la configuración guardada; null si no hay nada o está corrupta. */
export function leerCamposGuardados(clave: string = CLAVE_FORMULARIO): CampoFormulario[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(clave);
    if (!raw) return null;
    return sanearCampos(JSON.parse(raw));
  } catch {
    return null;
  }
}

/** Guarda la configuración en localStorage; false si el navegador lo rechaza. */
export function guardarCamposEnDisco(
  campos: CampoFormulario[],
  clave: string = CLAVE_FORMULARIO,
): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(clave, JSON.stringify(campos));
    return true;
  } catch {
    return false;
  }
}

/** Convierte "Mañana, Tarde, Noche" en ["Mañana", "Tarde", "Noche"]. */
export function parsearOpciones(texto: string): string[] {
  return texto
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
}

/** Valor crudo de un input según el tipo de campo (checkbox guarda booleano). */
export function valorCampo(tipo: TipoCampo, bruto: string | boolean): string | boolean {
  return tipo === "checkbox" ? Boolean(bruto) : String(bruto ?? "").trim();
}

/** Un campo obligatorio está cumplido si el texto no está vacío o el checkbox está marcado. */
export function respuestaCompletada(campo: CampoFormulario, valor: string | boolean): boolean {
  if (!campo.obligatorio) return true;
  return campo.tipo === "checkbox" ? valor === true : String(valor ?? "").trim() !== "";
}

export function reducer(state: CrmState, accion: Accion): CrmState {
  switch (accion.tipo) {
    case "INICIAR_SESION":
      return { ...state, sesion: accion.sesion };
    case "CERRAR_SESION":
      return { ...state, sesion: null };
    case "CREAR_LEAD": {
      const vendedor = siguienteVendedor(state.vendedores, state.ultimoVendedorId);
      const lead: Lead = {
        ...accion.datos,
        id: `l${state.siguienteId}`,
        vendedorId: vendedor ? vendedor.id : null,
        estado: "NUEVO",
        fechaCreacion: accion.ahora,
        venta: null,
      };
      return {
        ...state,
        leads: [lead, ...state.leads],
        ultimoVendedorId: vendedor ? vendedor.id : state.ultimoVendedorId,
        siguienteId: state.siguienteId + 1,
      };
    }
    case "CONTACTAR":
      return {
        ...state,
        leads: state.leads.map((l) =>
          l.id === accion.leadId && l.estado === "NUEVO" ? { ...l, estado: "GESTIONANDO" } : l,
        ),
      };
    case "NO_PROCEDIO":
      return {
        ...state,
        leads: state.leads.map((l) =>
          l.id === accion.leadId && estaAbierto(l.estado) ? { ...l, estado: "NO_PROCEDIO" } : l,
        ),
      };
    case "REGISTRAR_VENTA": {
      const servicio = state.servicios.find((s) => s.id === accion.servicioId);
      // Cédula/RUC y comprobante son obligatorios para enviar la venta a verificación.
      if (
        !servicio ||
        !cedulaValida(accion.cedula) ||
        !accion.voucherUrl ||
        !cantidadValida(accion.cantidad)
      ) {
        return state;
      }
      return {
        ...state,
        leads: state.leads.map((l) =>
          l.id === accion.leadId && estaAbierto(l.estado)
            ? {
                ...l,
                estado: "POR_VERIFICAR",
                venta: {
                  servicioNombre: servicio.nombre,
                  precio: servicio.precio,
                  cantidad: accion.cantidad,
                  cedula: accion.cedula.trim(),
                  voucherUrl: accion.voucherUrl,
                  fechaRegistro: accion.ahora,
                  fechaConfirmacion: null,
                  comisionPct: null,
                  numeroFactura: null,
                },
              }
            : l,
        ),
      };
    }
    case "CONFIRMAR_PAGO": {
      const lead = state.leads.find((l) => l.id === accion.leadId);
      if (!lead || lead.estado !== "POR_VERIFICAR" || !lead.venta) return state;
      const vendedor = state.vendedores.find((v) => v.id === lead.vendedorId);
      const venta: Venta = {
        ...lead.venta,
        fechaConfirmacion: accion.ahora,
        comisionPct: vendedor ? vendedor.comision : 0,
        numeroFactura: numeroFactura(state.siguienteFactura),
      };
      return {
        ...state,
        siguienteFactura: state.siguienteFactura + 1,
        leads: state.leads.map((l) =>
          l.id === lead.id ? { ...l, estado: "VENTA_CONCRETADA", venta } : l,
        ),
      };
    }
    case "CAMBIAR_ESTADO_VENDEDOR":
      return {
        ...state,
        vendedores: state.vendedores.map((v) =>
          v.id === accion.vendedorId ? { ...v, estado: accion.estado } : v,
        ),
      };
    case "EDITAR_COMISION":
      return {
        ...state,
        vendedores: state.vendedores.map((v) =>
          v.id === accion.vendedorId ? { ...v, comision: limitarComision(accion.comision) } : v,
        ),
      };
    case "AGREGAR_VENDEDOR":
      return {
        ...state,
        siguienteId: state.siguienteId + 1,
        vendedores: [
          ...state.vendedores,
          {
            id: `v${state.siguienteId}`,
            nombre: accion.nombre,
            estado: "OPERATIVO",
            comision: limitarComision(accion.comision),
            eliminado: false,
          },
        ],
      };
    case "ELIMINAR_VENDEDOR": {
      // Se conserva como "eliminado" para que sus facturas y comisiones sigan mostrando su nombre.
      const vendedores = state.vendedores.map((v) =>
        v.id === accion.vendedorId ? { ...v, eliminado: true } : v,
      );
      let ultimo = state.ultimoVendedorId;
      // Sus leads sin cerrar se reparten de nuevo entre quienes siguen operativos.
      const leads = [...state.leads]
        .reverse()
        .map((l) => {
          if (
            l.vendedorId !== accion.vendedorId ||
            l.estado === "VENTA_CONCRETADA" ||
            l.estado === "NO_PROCEDIO"
          )
            return l;
          const nuevo = siguienteVendedor(vendedores, ultimo);
          if (nuevo) ultimo = nuevo.id;
          return { ...l, vendedorId: nuevo ? nuevo.id : null };
        })
        .reverse();
      return { ...state, vendedores, leads, ultimoVendedorId: ultimo };
    }
    case "AGREGAR_SERVICIO":
      return {
        ...state,
        siguienteId: state.siguienteId + 1,
        servicios: [
          ...state.servicios,
          {
            id: `s${state.siguienteId}`,
            nombre: accion.nombre,
            precio: redondear(accion.precio),
            datoAdicional: accion.datoAdicional,
          },
        ],
      };
    case "ELIMINAR_SERVICIO":
      return { ...state, servicios: state.servicios.filter((s) => s.id !== accion.servicioId) };
    case "AGREGAR_CAMPO_FORM": {
      const campo = { ...accion.campo, id: "" };
      if (!campo.etiqueta.trim()) return state;
      // Id sin colisiones: el siguiente libre contando los campos ya persistidos en localStorage.
      let n = state.siguienteId;
      while (state.camposFormulario.some((c) => c.id === `cf${n}`)) n++;
      campo.id = `cf${n}`;
      return {
        ...state,
        siguienteId: n + 1,
        camposFormulario: [...state.camposFormulario, campo],
      };
    }
    case "ACTUALIZAR_CAMPO_FORM":
      return {
        ...state,
        camposFormulario: state.camposFormulario.map((c) =>
          c.id === accion.id && accion.campo.etiqueta.trim() ? { ...c, ...accion.campo } : c,
        ),
      };
    case "ELIMINAR_CAMPO_FORM":
      return {
        ...state,
        camposFormulario: state.camposFormulario.filter((c) => c.id !== accion.id),
      };
  }
}

export interface VentaConcretada {
  lead: Lead;
  venta: Venta;
  comision: number;
}

export function ventasConcretadas(state: CrmState): VentaConcretada[] {
  const lista: VentaConcretada[] = [];
  for (const lead of state.leads) {
    if (lead.estado === "VENTA_CONCRETADA" && lead.venta) {
      lista.push({
        lead,
        venta: lead.venta,
        comision: comisionDe(montoVenta(lead.venta), lead.venta.comisionPct ?? 0),
      });
    }
  }
  return lista;
}

export function resumenVendedor(state: CrmState, vendedorId: string) {
  const ventas = ventasConcretadas(state).filter((v) => v.lead.vendedorId === vendedorId);
  return {
    ventas,
    totalVendido: redondear(ventas.reduce((s, v) => s + montoVenta(v.venta), 0)),
    comisiones: redondear(ventas.reduce((s, v) => s + v.comision, 0)),
  };
}

export function metricas(state: CrmState, ahora: Date) {
  const ventas = ventasConcretadas(state);
  const delMes = ventas.filter((v) => {
    const f = new Date(v.venta.fechaConfirmacion ?? v.venta.fechaRegistro);
    return f.getMonth() === ahora.getMonth() && f.getFullYear() === ahora.getFullYear();
  });
  const servicios = new Map<string, { nombre: string; cantidad: number; monto: number }>();
  for (const v of ventas) {
    const actual = servicios.get(v.venta.servicioNombre) ?? {
      nombre: v.venta.servicioNombre,
      cantidad: 0,
      monto: 0,
    };
    actual.cantidad += v.venta.cantidad;
    actual.monto = redondear(actual.monto + montoVenta(v.venta));
    servicios.set(v.venta.servicioNombre, actual);
  }
  return {
    ingresosMes: redondear(delMes.reduce((s, v) => s + montoVenta(v.venta), 0)),
    ventasConcretadas: ventas.length,
    comisionesPorPagar: redondear(ventas.reduce((s, v) => s + v.comision, 0)),
    leadsActivos: state.leads.filter(
      (l) => l.estado !== "VENTA_CONCRETADA" && l.estado !== "NO_PROCEDIO",
    ).length,
    noProcedieron: state.leads.filter((l) => l.estado === "NO_PROCEDIO").length,
    porVerificar: state.leads.filter((l) => l.estado === "POR_VERIFICAR").length,
    porVendedor: state.vendedores
      .map((vendedor) => ({ vendedor, ...resumenVendedor(state, vendedor.id) }))
      .filter((f) => !f.vendedor.eliminado || f.ventas.length > 0),
    rankingServicios: [...servicios.values()].sort(
      (a, b) => b.cantidad - a.cantidad || b.monto - a.monto,
    ),
  };
}

/** Imagen de ejemplo de un comprobante de transferencia (para la demostración). */
export function comprobanteDemo(cliente: string, monto: number, referencia: string) {
  const limpio = cliente.replace(/[<>&]/g, "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="460" viewBox="0 0 360 460" font-family="Arial, sans-serif">
<rect width="360" height="460" rx="18" fill="#f4f6fb"/>
<rect x="20" y="20" width="320" height="420" rx="14" fill="#ffffff" stroke="#d9deea"/>
<rect x="20" y="20" width="320" height="74" rx="14" fill="#1f3a8a"/>
<text x="40" y="54" fill="#ffffff" font-size="17" font-weight="700">Banco del Pacífico Andino</text>
<text x="40" y="76" fill="#c7d2fe" font-size="12">Comprobante de transferencia</text>
<circle cx="180" cy="140" r="24" fill="#16a34a"/>
<path d="M169 140l8 8 15-16" stroke="#ffffff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
<text x="180" y="192" text-anchor="middle" font-size="14" fill="#475569">Transferencia exitosa</text>
<text x="180" y="230" text-anchor="middle" font-size="32" font-weight="700" fill="#0f172a">$${monto.toFixed(2)}</text>
<line x1="40" y1="258" x2="320" y2="258" stroke="#e2e8f0" stroke-dasharray="4 4"/>
<text x="40" y="288" font-size="12" fill="#64748b">Ordenante</text>
<text x="320" y="288" text-anchor="end" font-size="12" fill="#0f172a">${limpio}</text>
<text x="40" y="318" font-size="12" fill="#64748b">Beneficiario</text>
<text x="320" y="318" text-anchor="end" font-size="12" fill="#0f172a">Andrea Educatips</text>
<text x="40" y="348" font-size="12" fill="#64748b">Cuenta destino</text>
<text x="320" y="348" text-anchor="end" font-size="12" fill="#0f172a">Ahorros ****4589</text>
<text x="40" y="378" font-size="12" fill="#64748b">Referencia</text>
<text x="320" y="378" text-anchor="end" font-size="12" fill="#0f172a">${referencia}</text>
<text x="180" y="420" text-anchor="middle" font-size="10" fill="#94a3b8">Imagen de ejemplo para demostración</text>
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function estadoInicial(ahora: Date): CrmState {
  const hace = (horas: number) => new Date(ahora.getTime() - horas * 3_600_000).toISOString();
  const servicios: Servicio[] = [
    {
      id: "s1",
      nombre: "Asesoría Académica Personalizada",
      precio: 45,
      datoAdicional: "Modalidad: Zoom en vivo",
    },
    {
      id: "s2",
      nombre: "Curso Intensivo de Oratoria",
      precio: 120,
      datoAdicional: "Duración: 4 semanas",
    },
    {
      id: "s3",
      nombre: "Taller de Estrategias de Estudio",
      precio: 35,
      datoAdicional: "Duración: 3 horas",
    },
    {
      id: "s4",
      nombre: "Mentoría de Marca Personal",
      precio: 180,
      datoAdicional: "Duración: 6 semanas",
    },
    {
      id: "s5",
      nombre: "Pack de Recursos Digitales",
      precio: 25,
      datoAdicional: "Acceso: descarga inmediata",
    },
    { id: "s6", nombre: "Consultoría 1 a 1", precio: 60, datoAdicional: "Sesión: 60 minutos" },
  ];
  const venta = (
    servicioId: string,
    cliente: string,
    cedula: string,
    horas: number,
    confirmada: { pct: number; factura: number } | null,
  ): Venta => {
    const s = servicios.find((x) => x.id === servicioId);
    const precio = s ? s.precio : 0;
    return {
      servicioNombre: s ? s.nombre : "",
      precio,
      cantidad: 1,
      cedula,
      voucherUrl: comprobanteDemo(cliente, desglose(precio).total, `TRX-${cedula.slice(-6)}`),
      fechaRegistro: hace(horas + 2),
      fechaConfirmacion: confirmada ? hace(horas) : null,
      comisionPct: confirmada ? confirmada.pct : null,
      numeroFactura: confirmada ? numeroFactura(confirmada.factura) : null,
    };
  };
  return {
    sesion: null,
    vendedores: [
      { id: "v1", nombre: "Carlos Pérez", estado: "OPERATIVO", comision: 12, eliminado: false },
      { id: "v2", nombre: "María Gómez", estado: "OPERATIVO", comision: 15, eliminado: false },
      { id: "v3", nombre: "Luis Torres", estado: "VACACIONES", comision: 10, eliminado: false },
    ],
    servicios,
    // Campos adicionales del formulario público, configurados por la administradora.
    camposFormulario: [
      {
        id: "cf1",
        etiqueta: "¿En qué horario prefieres tu asesoría?",
        tipo: "select",
        opciones: ["Mañana (8:00-12:00)", "Tarde (13:00-17:00)", "Noche (18:00-22:00)"],
        obligatorio: true,
        activo: true,
      },
      {
        id: "cf2",
        etiqueta: "Cuéntanos brevemente tu objetivo",
        tipo: "textarea",
        opciones: [],
        obligatorio: false,
        activo: true,
      },
      {
        id: "cf3",
        etiqueta: "¿Aceptas recibir promociones por WhatsApp?",
        tipo: "checkbox",
        opciones: [],
        obligatorio: false,
        activo: false,
      },
    ],
    leads: [
      {
        id: "l6",
        nombre: "Andrés Salazar",
        telefono: "+593 98 114 5520",
        correo: "andres.salazar@gmail.com",
        red: "TikTok",
        servicioId: "s5",
        vendedorId: "v2",
        estado: "NUEVO",
        fechaCreacion: hace(1),
        venta: null,
        respuestas: [],
      },
      {
        id: "l5",
        nombre: "Gabriela Vera",
        telefono: "+593 99 320 7741",
        correo: "gaby.vera@hotmail.com",
        red: "Instagram",
        servicioId: "s3",
        vendedorId: "v1",
        estado: "VENTA_CONCRETADA",
        fechaCreacion: hace(30),
        venta: venta("s3", "Gabriela Vera", "1718453302", 3, { pct: 12, factura: 2 }),
        respuestas: [],
      },
      {
        id: "l4",
        nombre: "Esteban Mora",
        telefono: "+593 98 760 2219",
        correo: "emora@moraasociados.ec",
        red: "X",
        servicioId: "s6",
        vendedorId: "v2",
        estado: "VENTA_CONCRETADA",
        fechaCreacion: hace(50),
        venta: venta("s6", "Esteban Mora", "1790045218001", 6, { pct: 15, factura: 1 }),
        respuestas: [],
      },
      {
        id: "l3",
        nombre: "Paola Cedeño",
        telefono: "+593 96 455 1038",
        correo: "paola.cedeno@outlook.com",
        red: "TikTok",
        servicioId: "s4",
        vendedorId: "v1",
        estado: "POR_VERIFICAR",
        fechaCreacion: hace(20),
        venta: venta("s4", "Paola Cedeño", "1311874490", 1, null),
        respuestas: [],
      },
      {
        id: "l2",
        nombre: "Jorge Andrade",
        telefono: "+593 99 601 8872",
        correo: "jorge.andrade@gmail.com",
        red: "Facebook",
        servicioId: "s2",
        vendedorId: "v2",
        estado: "GESTIONANDO",
        fechaCreacion: hace(10),
        venta: null,
        respuestas: [
          {
            etiqueta: "¿En qué horario prefieres tu asesoría?",
            tipo: "select",
            valor: "Noche (18:00-22:00)",
          },
          {
            etiqueta: "Cuéntanos brevemente tu objetivo",
            tipo: "textarea",
            valor: "Necesito hablar en público sin nervios para exponer mi tesis.",
          },
        ],
      },
      {
        id: "l1",
        nombre: "Daniela Ruiz",
        telefono: "+593 98 245 6610",
        correo: "dani.ruiz@gmail.com",
        red: "Instagram",
        servicioId: "s1",
        vendedorId: "v1",
        estado: "NUEVO",
        fechaCreacion: hace(4),
        venta: null,
        respuestas: [
          {
            etiqueta: "¿En qué horario prefieres tu asesoría?",
            tipo: "select",
            valor: "Tarde (13:00-17:00)",
          },
        ],
      },
    ],
    ultimoVendedorId: "v2",
    siguienteId: 7,
    siguienteFactura: 3,
  };
}
