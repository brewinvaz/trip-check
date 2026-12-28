import { describe, expect, it, vi } from "vitest";
import { query } from "@/lib/server/db";
import { forgetDevice, readDevice } from "@/lib/server/push";

vi.mock("@/lib/server/db");

const endpoint = "https://fcm.googleapis.com/fcm/send/abc";
const keys = {
  p256dh: Buffer.alloc(65, 1).toString("base64url"),
  auth: Buffer.alloc(16, 1).toString("base64url"),
};

describe("a device for notifications", () => {
  it("is what a browser says it is", () => {
    expect(readDevice({ endpoint, keys })).toEqual({ endpoint, ...keys });
    expect(readDevice({ endpoint: "https://example.com/abc", keys })).toBeNull();
  });

  it("can't have a hidden character, which the database refuses", () => {
    expect(readDevice({ endpoint: `${endpoint}\0`, keys })).toBeNull();
    expect(readDevice({ endpoint, keys: { ...keys, p256dh: `${keys.p256dh}\0` } })).toBeNull();
    expect(readDevice({ endpoint, keys: { ...keys, auth: `${keys.auth}\0` } })).toBeNull();
  });

  it("isn't looked for by an address that can't be saved", async () => {
    await forgetDevice(`${endpoint}\0`);
    expect(query).not.toHaveBeenCalled();
    await forgetDevice(endpoint);
    expect(query).toHaveBeenCalledOnce();
  });
});
