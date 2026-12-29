"use client";

import { useRouter } from "next/navigation";
import Image from "next/image";
import { useEffect, useState, useTransition } from "react";
import { testProviders, type TestMode, type TestState } from "@/content/payment-test";
import { paymentStep } from "./actions";

export function GrainThumbnail({ crop }: { crop: string }) {
  const [fallback, setFallback] = useState(false);
  return <Image src={fallback ? "/rg-logo.png" : crop === "bajra" ? "/bajra-1-320.webp" : "/farm-photo/rice"} alt="" width={84} height={84}
    unoptimized onError={() => setFallback(true)} />;
}

export function PrintReceipt({ hi }: { hi: boolean }) {
  return (
    <button type="button" className="btn btn-primary mt-5 w-full" onClick={() => window.print()}>
      {hi ? "रसीद प्रिंट या सेव करें" : "Print or save receipt"}
    </button>
  );
}

export function TestControls({
  id,
  attempt,
  mode,
  state,
  hi,
  resume,
}: {
  id: string;
  attempt: number;
  mode: TestMode;
  state: TestState;
  hi: boolean;
  resume: boolean;
}) {
  const [busy, start] = useTransition();
  const [error, setError] = useState(false);
  const router = useRouter();
  const t = (en: string, hindi: string) => (hi ? hindi : en);
  const simulated = mode === "simulator";
  const gateway = testProviders[mode];
  function run(intent: Parameters<typeof paymentStep>[2]) {
    if (busy) return;
    start(async () => {
      try {
        const result = await paymentStep(id, attempt, intent);
        setError(!!result.error);
        if (result.url) {
          window.location.assign(result.url);
          return;
        }
      } catch {
        setError(true);
      }
      router.refresh();
    });
  }
  useEffect(() => {
    if (state !== "pending" || mode === "simulator") return;
    let active = true;
    const timers = [1500, 6000, 16000, 35000, 65000].map((delay) =>
      setTimeout(async () => {
        try {
          const result = await paymentStep(id, attempt, "check");
          if (active) setError(!!result.error);
        } catch {
          if (active) setError(true);
        }
        if (active) router.refresh();
      }, delay),
    );
    return () => {
      active = false;
      timers.forEach(clearTimeout);
    };
  }, [id, attempt, state, mode, router]);
  if (state === "completed") return null;
  return (
    <fieldset disabled={busy} className="mt-5 grid gap-3">
      {state === "pending" ? (
        <>
          {simulated ? (
            <>
              <button className="btn btn-primary" onClick={() => run("completed")}>
                {t("Simulate success", "सफल भुगतान का अभ्यास")}
              </button>
              <button className="btn btn-quiet" onClick={() => run("failed")}>
                {t("Simulate failure", "असफल भुगतान का अभ्यास")}
              </button>
            </>
          ) : (
            resume && (
              <button className="btn btn-primary" onClick={() => run("resume")}>
                {t(`Resume ${gateway} test`, `${gateway} परीक्षण जारी रखें`)}
              </button>
            )
          )}
          {!simulated && (
            <button className="text-link min-h-11" onClick={() => run("check")}>
              {t("Check status", "स्थिति जाँचें")}
            </button>
          )}
        </>
      ) : attempt < 3 ? (
        <button className="btn btn-primary" onClick={() => run("begin")}>
          {attempt
            ? t("Retry test", "फिर से कोशिश करें")
            : simulated
              ? t("Start simulation", "अभ्यास शुरू करें")
              : t(`Continue to ${gateway}`, `${gateway} पर आगे बढ़ें`)}
        </button>
      ) : (
        <p>
          {t(
            "Test limit reached. Create a new test from the dashboard.",
            "तीन कोशिशें हो चुकी हैं। डैशबोर्ड से नया परीक्षण शुरू करें।",
          )}
        </p>
      )}
      <span role="status">
        {busy
          ? t("Checking…", "कृपया रुकें…")
          : error
            ? t(
                "Couldn’t verify this attempt. Refresh and check its status before retrying.",
                "पुष्टि नहीं हो सकी। दोबारा कोशिश से पहले पन्ना रीफ़्रेश कर स्थिति जाँचें।",
              )
            : ""}
      </span>
    </fieldset>
  );
}
