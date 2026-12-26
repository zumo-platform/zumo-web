"use client";

import { useCallback, useState } from "react";

import { AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { WhatsAppConnect } from "@/components/settings/whatsapp-connect";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { connectWhatsappViaProxy, disconnectWhatsappViaProxy } from "@/lib/dashboard-api";
import type { WhatsappConnectPayload, WhatsappStatusResult } from "@/lib/dashboard-types";

type Props = Readonly<{
  appId: string;
  configId: string;
  initialStatus: WhatsappStatusResult | null;
  canEdit: boolean;
}>;

const STEPS = [
  {
    title: "Iniciá sesión con Facebook",
    detail: "Usá la cuenta que administra tu negocio. Se abre en una ventana aparte.",
  },
  {
    title: "Elegí tu número de WhatsApp Business",
    detail: "Podés seguir usando la app WhatsApp Business en tu celular.",
  },
  {
    title: "Empezá a recibir pedidos",
    detail: "Los mensajes de tus clientes llegan al Inbox y la IA los clasifica.",
  },
] as const;

export function SettingsWhatsappView({ appId, configId, initialStatus, canEdit }: Props) {
  const router = useRouter();
  const [status, setStatus] = useState<WhatsappStatusResult | null>(initialStatus);
  const [connecting, setConnecting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleComplete = useCallback(
    async (payload: WhatsappConnectPayload) => {
      setConnecting(true);
      try {
        const result = await connectWhatsappViaProxy(payload);
        if (!result?.ok) {
          toast.error(result?.detail?.trim() || "No se pudo conectar WhatsApp. Intentá de nuevo.");
          return;
        }
        toast.success("WhatsApp conectado correctamente.");
        setStatus({
          connected: true,
          tokenValid: true,
          tokenType: "unknown",
          expiresAt: null,
          message: "",
          phone: result.phone ?? null,
        });
        router.refresh();
      } finally {
        setConnecting(false);
      }
    },
    [router],
  );

  const handleDisconnect = useCallback(async () => {
    setDisconnecting(true);
    try {
      const result = await disconnectWhatsappViaProxy();
      if (!result?.ok) {
        toast.error("No se pudo desconectar WhatsApp.");
        return;
      }
      toast.success("WhatsApp desconectado.");
      setStatus({
        connected: false,
        tokenValid: false,
        tokenType: "none",
        expiresAt: null,
        message: "",
        phone: null,
      });
      router.refresh();
    } finally {
      setDisconnecting(false);
      setConfirmOpen(false);
    }
  }, [router]);

  const hasNumber = status?.connected === true;
  const isWorking = hasNumber && status.tokenValid;
  /** The check itself failed, so the connection may still be fine. */
  const isUnverified = hasNumber && !isWorking && status.tokenType === "unknown";
  const phone = status?.phone?.trim() || null;

  const connectButton = (label: string, variant?: "default" | "outline") => (
    <WhatsAppConnect
      appId={appId}
      configId={configId}
      disabled={!canEdit || disconnecting}
      label={label}
      variant={variant}
      onComplete={(payload) => void handleComplete(payload)}
    />
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-semibold text-2xl tracking-tight">Conexión de WhatsApp</h1>
        <p className="mt-1 text-muted-foreground text-sm">
          Conectá el WhatsApp Business de tu empresa para recibir pedidos en Zumo.
        </p>
      </div>

      {status === null ? (
        <div className="space-y-4 rounded-lg border p-6">
          <p className="text-sm">No pudimos revisar el estado de WhatsApp.</p>
          <Button type="button" variant="outline" onClick={() => window.location.reload()}>
            Volver a intentar
          </Button>
        </div>
      ) : connecting ? (
        <div className="flex items-center gap-3 rounded-lg border p-6 text-sm" role="status">
          <Loader2 aria-hidden className="size-5 animate-spin text-muted-foreground" />
          <span>Conectando tu WhatsApp. No cerrés esta página.</span>
        </div>
      ) : hasNumber ? (
        <div className="space-y-5 rounded-lg border p-6">
          {isWorking ? (
            <div className="flex items-center gap-2 text-green-700 dark:text-green-400">
              <CheckCircle2 aria-hidden className="size-5 shrink-0" />
              <span className="font-medium">WhatsApp conectado</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-red-700 dark:text-red-400">
              <AlertTriangle aria-hidden className="size-5 shrink-0" />
              <span className="font-medium">
                {isUnverified
                  ? "No pudimos comprobar la conexión de WhatsApp"
                  : "La conexión de WhatsApp no está funcionando"}
              </span>
            </div>
          )}

          {phone ? <p className="font-semibold text-xl tabular-nums">{phone}</p> : null}

          <p className="text-muted-foreground text-sm">
            {isWorking
              ? "Los mensajes que tus clientes mandan a este número llegan al Inbox."
              : isUnverified
                ? "Recargá la página en unos minutos. Si sigue igual, volvé a conectar el número."
                : "No están entrando pedidos por este número. Volvé a conectarlo para recibirlos."}
          </p>

          <div className="flex flex-wrap gap-2">
            {isWorking ? connectButton("Cambiar número", "outline") : connectButton("Volver a conectar")}
            <Button
              className="text-destructive hover:text-destructive"
              disabled={!canEdit || disconnecting}
              type="button"
              variant="ghost"
              onClick={() => setConfirmOpen(true)}
            >
              Desconectar
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-6 rounded-lg border p-6">
          <ol className="space-y-4">
            {STEPS.map((step, index) => (
              <li className="flex gap-3" key={step.title}>
                <span
                  aria-hidden
                  className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted font-medium text-xs"
                >
                  {index + 1}
                </span>
                <div>
                  <p className="font-medium text-sm">{step.title}</p>
                  <p className="text-muted-foreground text-sm">{step.detail}</p>
                </div>
              </li>
            ))}
          </ol>
          {configId ? (
            connectButton("Conectar WhatsApp")
          ) : (
            <p className="text-destructive text-sm">
              La conexión de WhatsApp desde Zumo todavía no está habilitada.
            </p>
          )}
        </div>
      )}

      {canEdit ? null : (
        <p className="text-muted-foreground text-sm">
          Solo propietarios y operadores pueden cambiar la conexión.
        </p>
      )}

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Desconectar WhatsApp?</AlertDialogTitle>
            <AlertDialogDescription>
              Zumo deja de recibir pedidos por este número hasta que lo volvás a conectar. Tus
              conversaciones y pedidos no se borran.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={disconnecting}>Cancelar</AlertDialogCancel>
            <Button
              disabled={disconnecting}
              type="button"
              variant="destructive"
              onClick={() => void handleDisconnect()}
            >
              {disconnecting ? "Desconectando…" : "Desconectar"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
