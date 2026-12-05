import { describe, expect, it } from "vitest";
import {
  comisionDe,
  desglose,
  estadoInicial,
  reducer,
  resumenVendedor,
  siguienteVendedor,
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
  cedula: "1104567823",
  telefono: "0999999999",
  correo: "c@x.com",
  red: "Instagram",
  servicioId: "s1",
};

const crear = (s: CrmState) => reducer(s, { tipo: "CREAR_LEAD", datos, ahora: "2026-12-05T12:00:00Z" });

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
