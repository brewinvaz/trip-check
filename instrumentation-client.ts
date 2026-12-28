import { catchInstallOffer } from "@/lib/client/install";

catchInstallOffer();

// It says so when there's no connection. Notifications use it too, once someone turns them on.
if ("serviceWorker" in navigator)
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
