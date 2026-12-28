"use client";

import { call } from "./api";
import { isInstalled, isIPhone } from "./device";

/** "install": an iPhone that has to add the app to its Home Screen first. */
export type PushState = "off" | "on" | "blocked" | "install" | "unsupported";

interface PushAnswer {
  publicKey: string;
  endpoints: string[];
}

async function subscription(): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.getRegistration();
  return (await registration?.pushManager.getSubscription()) ?? null;
}

/** On only when this browser and the account agree, so a shared phone never claims too much. */
export async function readPush(): Promise<PushState> {
  if (!("serviceWorker" in navigator && "PushManager" in window && "Notification" in window))
    return isIPhone() && !isInstalled() ? "install" : "unsupported";
  if (Notification.permission === "denied") return "blocked";
  const device = await subscription();
  if (!device || Notification.permission !== "granted") return "off";
  const { endpoints } = await call<PushAnswer>("/api/push");
  return endpoints.includes(device.endpoint) ? "on" : "off";
}

/** Call it from a tap: browsers only show their question then. */
export async function turnOnPush(): Promise<PushState> {
  const answer = await Notification.requestPermission();
  if (answer !== "granted") return answer === "denied" ? "blocked" : "off";
  await navigator.serviceWorker.register("/sw.js");
  const { pushManager } = await navigator.serviceWorker.ready;
  const { publicKey } = await call<PushAnswer>("/api/push");
  const device = await subscribe(pushManager, publicKey);
  await call("/api/push", { body: device.toJSON() });
  return "on";
}

async function subscribe(manager: PushManager, applicationServerKey: string) {
  const options = { userVisibleOnly: true, applicationServerKey };
  try {
    return await manager.subscribe(options);
  } catch (error) {
    // A device that was set up with another key has to let go of it first.
    const old = await manager.getSubscription();
    if (!old) throw error;
    await old.unsubscribe();
    return manager.subscribe(options);
  }
}

export async function turnOffPush(): Promise<PushState> {
  const device = await subscription();
  if (device) {
    await call("/api/push", { method: "DELETE", body: { endpoint: device.endpoint } });
    await device.unsubscribe();
  }
  return "off";
}

export async function sendTestPush(): Promise<PushState> {
  const device = await subscription();
  await call("/api/push/test", { body: { endpoint: device?.endpoint } });
  return "on";
}
