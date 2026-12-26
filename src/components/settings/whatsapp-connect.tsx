"use client";

import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import type { WhatsappConnectPayload } from "@/lib/dashboard-types";

/** Meta reports a different event when the business keeps its number in the WhatsApp Business app. */
const FINISH_EVENTS = new Set(["FINISH", "FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING"]);

type Props = {
  appId: string;
  configId: string;
  /** Called with the data needed for the backend connect call. */
  onComplete: (payload: WhatsappConnectPayload) => void;
  disabled?: boolean;
  label?: string;
  variant?: "default" | "outline";
};

declare global {
  interface Window {
    FB?: {
      init: (params: Record<string, unknown>) => void;
      login: (
        cb: (resp: { authResponse?: { code?: string } }) => void,
        opts: Record<string, unknown>,
      ) => void;
    };
    fbAsyncInit?: () => void;
  }
}

export function WhatsAppConnect({
  appId,
  configId,
  onComplete,
  disabled,
  label = "Conectar WhatsApp",
  variant,
}: Props) {
  const [sdkReady, setSdkReady] = useState(false);
  const [code, setCode] = useState<string | null>(null);
  const [wa, setWa] = useState<Omit<WhatsappConnectPayload, "code"> | null>(null);

  useEffect(() => {
    if (window.FB) {
      setSdkReady(true);
      return;
    }
    window.fbAsyncInit = () => {
      window.FB?.init({ appId, autoLogAppEvents: true, xfbml: false, version: "v25.0" });
      setSdkReady(true);
    };
    const script = document.createElement("script");
    script.src = "https://connect.facebook.net/en_US/sdk.js";
    script.async = true;
    script.defer = true;
    script.crossOrigin = "anonymous";
    document.body.appendChild(script);
  }, [appId]);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (!event.origin.endsWith("facebook.com")) return;
      try {
        const data =
          typeof event.data === "string" ? JSON.parse(event.data) : event.data;
        if (data?.type === "WA_EMBEDDED_SIGNUP" && FINISH_EVENTS.has(data?.event) && data.data?.waba_id) {
          setWa({
            wabaId: String(data.data.waba_id),
            // Absent in the WhatsApp Business app flow; the backend looks it up.
            phoneNumberId: data.data.phone_number_id
              ? String(data.data.phone_number_id)
              : undefined,
          });
        }
      } catch {
        /* non-JSON messages from FB are expected; ignore */
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    if (code && wa) {
      onComplete({ code, ...wa });
      setCode(null);
      setWa(null);
    }
  }, [code, wa, onComplete]);

  const launch = useCallback(() => {
    if (!window.FB) return;
    window.FB.login(
      (resp) => {
        if (resp.authResponse?.code) setCode(resp.authResponse.code);
      },
      {
        config_id: configId,
        response_type: "code",
        override_default_response_type: true,
        extras: {
          setup: {},
          // Lets the business keep using its number in the WhatsApp Business app.
          featureType: "whatsapp_business_app_onboarding",
          sessionInfoVersion: "3",
        },
      },
    );
  }, [configId]);

  return (
    <Button
      disabled={disabled || !sdkReady || !configId}
      type="button"
      variant={variant}
      onClick={launch}
    >
      {label}
    </Button>
  );
}
