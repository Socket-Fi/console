import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { apiRequest } from "../../lib/api";

export default function EnvironmentBanner() {
  const banner = useRef(null);
  const [environment, setEnvironment] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/environment", { signal: controller.signal }).then(data => {
      if (!controller.signal.aborted) setEnvironment(data);
    }).catch(() => {});
    return () => controller.abort();
  }, []);
  useLayoutEffect(() => {
    const element = banner.current;
    const update = () => document.documentElement.style.setProperty("--console-banner-height", `${element?.getBoundingClientRect().height || 0}px`);
    update();
    const observer = new ResizeObserver(update);
    if (element) observer.observe(element);
    return () => { observer.disconnect(); document.documentElement.style.removeProperty("--console-banner-height"); };
  }, [environment]);
  if (!environment) return null;
  const testnet = environment.networks?.length === 1 && environment.networks[0] === "TESTNET";
  if (!environment.sandbox && !testnet) return null;
  return <div ref={banner} className={`sticky top-0 z-30 border-b px-4 py-2 text-center text-xs leading-5 ${environment.sandbox ? "border-amber-200 bg-amber-50 text-amber-950" : "border-indigo-200 bg-indigo-50 text-indigo-950"}`}>
    {environment.sandbox ? "Local sandbox · No live deployments or payments." : "Stellar Testnet · Real network transactions using test funds."}
    {import.meta.env.DEV && ["localhost", "127.0.0.1"].includes(window.location.hostname) && environment.emailCapture && <> <a className="font-semibold underline underline-offset-2" href="http://127.0.0.1:8027" target="_blank" rel="noreferrer">Open email inbox</a></>}
  </div>;
}
