import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { CrmApp } from "@/components/crm/CrmApp";
import { CrmProvider } from "@/components/crm/store";

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>) => {
    const out: { rol?: string; tab?: string } = {};
    const rol = search["rol"];
    const tab = search["tab"];
    if (typeof rol === "string") out.rol = rol;
    if (typeof tab === "string") out.tab = tab;
    return out;
  },
  head: () => ({
    meta: [
      { title: "Andrea Educatips · CRM de leads y ventas" },
      {
        name: "description",
        content:
          "Gestiona leads de redes sociales, repártelos entre vendedores, confirma pagos y emite facturas de demostración.",
      },
      { property: "og:title", content: "Andrea Educatips · CRM de leads y ventas" },
      {
        property: "og:description",
        content:
          "Gestiona leads de redes sociales, repártelos entre vendedores, confirma pagos y emite facturas de demostración.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { rol, tab } = Route.useSearch();
  return (
    <ClientOnly
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
          Cargando Andrea Educatips…
        </div>
      }
    >
      <CrmProvider>
        <CrmApp rol={rol ?? "publico"} tab={tab ?? ""} />
      </CrmProvider>
    </ClientOnly>
  );
}
