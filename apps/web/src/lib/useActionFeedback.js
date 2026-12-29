import { useCallback, useRef, useState } from "react";

export default function useActionFeedback() {
  const [notification, setNotification] = useState(null);
  const seen = useRef({});
  const serial = useRef(0);
  const show = useCallback((type, value) => {
    if (!value) {
      delete seen.current[type];
      setNotification(current => current?.type === type ? null : current);
      return;
    }
    const detail = typeof value === "string" ? { message: value } : value;
    const identity = JSON.stringify(detail);
    if (seen.current[type] === identity) return;
    seen.current[type] = identity;
    setNotification({ type, title: type === "error" ? "Couldn’t complete the request" : "Changes saved", ...detail, id: ++serial.current });
  }, []);
  const setError = useCallback(value => show("error", value), [show]);
  const setNotice = useCallback(value => show("success", value), [show]);
  const dismiss = useCallback(() => setNotification(null), []);
  return { notification, setError, setNotice, dismiss };
}
