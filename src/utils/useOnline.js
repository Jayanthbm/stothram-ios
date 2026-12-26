import { useSyncExternalStore } from "react";

const listeners = new Set();
let online = typeof navigator === "undefined" ? true : navigator.onLine !== false;

function handleChange() {
  online = navigator.onLine !== false;
  listeners.forEach((notify) => notify());
}

function subscribe(listener) {
  listeners.add(listener);
  if (listeners.size === 1) {
    online = navigator.onLine !== false;
    window.addEventListener("online", handleChange);
    window.addEventListener("offline", handleChange);
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      window.removeEventListener("online", handleChange);
      window.removeEventListener("offline", handleChange);
    }
  };
}

const snapshot = () => online;

export default function useOnline() {
  return useSyncExternalStore(subscribe, snapshot);
}
