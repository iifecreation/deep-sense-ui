"use client";

import { useEffect, useRef, useState } from "react";
import type { DailyCall } from "@daily-co/daily-js";
import { Button } from "@/components/ui/button";

/** What the join-token endpoints return. The token goes to the SDK only: never into a URL, a log or storage. */
export interface VideoJoin {
  room_url: string;
  token: string;
  expires_at: string;
}

type Phase = "idle" | "joining" | "joined" | "left" | "error";

const isDailyRoom = (url: string) => {
  try {
    const host = new URL(url).hostname;
    return host === "daily.co" || host.endsWith(".daily.co");
  } catch {
    return false;
  }
};

/**
 * Joins a video identification call inside the page with Daily's prebuilt UI.
 *
 * A fresh short-lived token is requested on every join (they expire within minutes), so "Rejoin" works after
 * a dropped connection. Rooms that are not Daily rooms (the sandbox provider) show a placeholder instead of
 * loading the SDK.
 */
export function VideoCallFrame({
  getJoin,
  joinLabel = "Join video call",
  testId,
  onLeft,
}: {
  getJoin: () => Promise<VideoJoin>;
  joinLabel?: string;
  testId: string;
  onLeft?: () => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const call = useRef<DailyCall | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [sandbox, setSandbox] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const teardown = async () => {
    const current = call.current;
    call.current = null;
    if (current && !current.isDestroyed()) await current.destroy().catch(() => undefined);
  };

  useEffect(
    () => () => {
      void teardown();
    },
    [],
  );

  const join = async () => {
    setError(null);
    setPhase("joining");
    try {
      const { room_url: url, token } = await getJoin();
      if (!isDailyRoom(url)) {
        setSandbox(true);
        setPhase("joined");
        return;
      }
      setSandbox(false);
      const { default: Daily } = await import("@daily-co/daily-js");
      // Daily allows one call per page: drop any leftover instance first.
      await teardown();
      await Daily.getCallInstance()?.destroy();
      if (!container.current) throw new Error("The call area is not on the page");
      const instance = Daily.createFrame(container.current, {
        showLeaveButton: true,
        iframeStyle: { width: "100%", height: "100%", border: "0", borderRadius: "16px" },
      });
      call.current = instance;
      instance.on("left-meeting", () => {
        void teardown();
        setPhase("left");
        onLeft?.();
      });
      instance.on("error", (event) => {
        setError(event?.errorMsg || "The call ended unexpectedly");
        setPhase("error");
        void teardown();
      });
      await instance.join({ url, token });
      setPhase("joined");
    } catch (cause) {
      await teardown();
      setError(cause instanceof Error ? cause.message : "Could not join the call");
      setPhase("error");
    }
  };

  const leave = async () => {
    if (call.current) {
      await call.current.leave().catch(() => undefined);
    }
    await teardown();
    setPhase("left");
    onLeft?.();
  };

  const inCall = phase === "joining" || phase === "joined";
  return (
    <div className="space-y-2" data-testid={`${testId}-area`}>
      {!inCall && (
        <Button onClick={join} data-testid={testId}>
          {phase === "left" || phase === "error" ? "Rejoin call" : joinLabel}
        </Button>
      )}
      {inCall && (
        <Button variant="outline" size="sm" onClick={leave} data-testid={`${testId}-leave`}>
          Leave call
        </Button>
      )}
      {error && (
        <p className="text-sm text-red-600" role="alert" data-testid={`${testId}-error`}>
          {error}
        </p>
      )}
      {inCall && sandbox && (
        <div
          className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground"
          data-testid="video-call-sandbox"
        >
          Sandbox call: the sandbox provider has no real video. In production this area shows the live call.
        </div>
      )}
      <div
        ref={container}
        className={inCall && !sandbox ? "h-[480px] w-full overflow-hidden rounded-2xl bg-black" : "hidden"}
        data-testid={`${testId}-frame`}
      />
    </div>
  );
}
