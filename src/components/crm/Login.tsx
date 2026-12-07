import { useState, type FormEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { CircleAlert, GraduationCap, LockKeyhole, LogIn, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CREDENCIALES, autenticar } from "@/lib/crm";
import { useCrm } from "./store";

export function Login() {
  const { state, dispatch } = useCrm();
  const navigate = useNavigate();
  const [nombre, setNombre] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [error, setError] = useState("");

  const entrar = (e: FormEvent) => {
    e.preventDefault();
    if (!nombre.trim() || !contrasena) return setError("Ingresa tu usuario y contraseña.");
    const sesion = autenticar(state.vendedores, nombre, contrasena);
    if (!sesion) {
      setContrasena("");
      return setError("Usuario o contraseña incorrectos. Verifica tus datos.");
    }
    dispatch({ tipo: "INICIAR_SESION", sesion });
    setError("");
    const destino = sesion.tipo === "ADMIN" ? "admin" : sesion.vendedorId;
    void navigate({ to: "/", search: { rol: destino, tab: "" } });
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center py-8">
      <div className="rounded-3xl border bg-card p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <GraduationCap className="size-7" />
          </span>
          <h2 className="mt-3 text-xl font-extrabold">Iniciar sesión</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Acceso exclusivo para el equipo de Andrea Educatips
          </p>
        </div>

        <form onSubmit={entrar} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="usuario">Nombre / Usuario</Label>
            <div className="relative">
              <UserRound className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="usuario"
                list="usuarios-equipo"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej: Carlos Perez"
                autoComplete="username"
                className="pl-9"
              />
              <datalist id="usuarios-equipo">
                {CREDENCIALES.map((c) => (
                  <option key={c.nombre} value={c.nombre}>
                    {c.rol === "ADMIN" ? "Administradora" : "Vendedor"}
                  </option>
                ))}
              </datalist>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="contrasena">Contraseña</Label>
            <div className="relative">
              <LockKeyhole className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="contrasena"
                type="password"
                value={contrasena}
                onChange={(e) => setContrasena(e.target.value)}
                autoComplete="current-password"
                className="pl-9"
              />
            </div>
          </div>
          {error ? (
            <p role="alert" className="flex items-center gap-2 rounded-xl bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
              <CircleAlert className="size-4 shrink-0" /> {error}
            </p>
          ) : null}
          <Button type="submit" size="lg" className="w-full">
            <LogIn /> Entrar
          </Button>
        </form>

        <p className="mt-5 text-center text-xs text-muted-foreground">
          ¿Eres cliente? No necesitas iniciar sesión:{" "}
          <button
            type="button"
            className="font-semibold text-primary underline underline-offset-2"
            onClick={() => void navigate({ to: "/", search: { rol: "publico", tab: "" } })}
          >
            envía el formulario público
          </button>
          .
        </p>
      </div>
    </div>
  );
}
