import { describe, expect, it } from "vitest";
import { callLink, dialable, textLink } from "@/lib/emergency";

describe("dialable", () => {
  it("keeps a plain or international number", () => {
    expect(dialable("01700000000")).toBe("01700000000");
    expect(dialable("+880 1700-000000")).toBe("+8801700000000");
  });
  it("reads Bangla digits", () => {
    expect(dialable("০১৭০০-০০০০০০")).toBe("01700000000");
  });
  it("rejects anything that can't be dialled", () => {
    for (const bad of [null, undefined, "", "  ", "Ammu", "12", "0170000000x", "017+00000000", "1".repeat(16)]) expect(dialable(bad)).toBeNull();
  });
});

describe("links", () => {
  it("opens the dialler", () => {
    expect(callLink("999")).toBe("tel:999");
  });
  it("carries a Bangla message without breaking the link", () => {
    const link = textLink("01700000000", "শ্বাস নিতে কষ্ট & সাহায্য?");
    expect(link.startsWith("sms:01700000000?&body=")).toBe(true);
    expect(link.slice("sms:01700000000?&body=".length)).not.toMatch(/[&? ]/);
    expect(decodeURIComponent(link.split("body=")[1])).toBe("শ্বাস নিতে কষ্ট & সাহায্য?");
  });
});
