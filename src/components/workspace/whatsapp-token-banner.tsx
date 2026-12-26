"use client";

import { useState } from "react";

import { AlertTriangle, X } from "lucide-react";
import Link from "next/link";

import type { WhatsappStatusResult } from "@/lib/dashboard-types";

const EXPIRY_WARNING_MS = 7 * 24 * 60 * 60 * 1000;

function formatExpiresAt(iso: string | null): string | null {
  if (!iso) return null;
  try {
    return new Date(iso).toLocaleString("es-CR", {
      dateStyle: "short",
      timeStyle: "short",
    });
  } catch {
    return null;
  }
}

function getBannerConfig(status: WhatsappStatusResult | null): {
  color: "red" | "yellow";
  text: string;
} | null {
  if (!status) return null;

  if (status.tokenValid) {
    // Zumo renews the connection weeks ahead, so this close to the end the renewal is failing.
    const msLeft = status.expiresAt ? Date.parse(status.expiresAt) - Date.now() : Number.NaN;
    if (!(msLeft <= EXPIRY_WARNING_MS)) return null;
    return {
      color: "yellow",
      text: `⚠️ La conexión de WhatsApp vence pronto (${formatExpiresAt(status.expiresAt)}). Volvé a conectarlo para no perder pedidos.`,
    };
  }

  if (!status.connected || status.tokenType === "none") {
    return {
      color: "red",
      text: "⚠️ WhatsApp no está conectado. Conectalo para recibir pedidos.",
    };
  }

  if (status.tokenType === "unknown") {
    return {
      color: "yellow",
      text: "⚠️ No se pudo verificar el estado de WhatsApp. Revisá la configuración.",
    };
  }

  if (!status.tokenValid) {
    const when = formatExpiresAt(status.expiresAt);
    return {
      color: "red",
      text: when
        ? `⚠️ La conexión de WhatsApp venció (${when}). Volvé a conectarlo para seguir recibiendo pedidos.`
        : "⚠️ WhatsApp se desconectó. Volvé a conectarlo para seguir recibiendo pedidos.",
    };
  }

  return null;
}

export function WhatsappTokenBanner({
  status,
}: Readonly<{
  status: WhatsappStatusResult | null;
}>) {
  const [dismissed, setDismissed] = useState(false);
  const config = getBannerConfig(status);

  if (!config || dismissed) return null;

  const colorClasses =
    config.color === "red"
      ? "bg-red-50 border-red-200 text-red-800"
      : "bg-yellow-50 border-yellow-200 text-yellow-800";

  return (
    <div
      role="alert"
      className={`flex shrink-0 items-center justify-between gap-3 border-b px-4 py-2.5 text-sm ${colorClasses}`}
    >
      <div className="flex min-w-0 items-center gap-2">
        <AlertTriangle aria-hidden className="size-4 shrink-0" />
        <span className="min-w-0">{config.text}</span>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Link
          className="whitespace-nowrap rounded border border-current px-2.5 py-1 font-medium text-xs transition-opacity hover:opacity-80"
          href="/settings/whatsapp"
        >
          Conectar
        </Link>
        <button
          aria-label="Cerrar notificación"
          className="rounded p-0.5 transition-opacity hover:opacity-70"
          type="button"
          onClick={() => setDismissed(true)}
        >
          <X aria-hidden className="size-4" />
        </button>
      </div>
    </div>
  );
}
