import { describe, expect, it } from "vitest";
import { isPasswordRecoveryLink, passwordResetUrl } from "./password-recovery";

describe("password recovery", () => {
  it("returns recovery links to the requesting website for every account role", () => {
    expect(passwordResetUrl("https://horizon-supreme-coffee-qhmq.vercel.app")).toBe("https://horizon-supreme-coffee-qhmq.vercel.app/reset-password");
    expect(passwordResetUrl("https://coffeecompanysystem.lovable.app")).toBe("https://coffeecompanysystem.lovable.app/reset-password");
  });
  it("recognizes password recovery and invite links, not ordinary sign-in links", () => {
    expect(isPasswordRecoveryLink("#access_token=test&type=recovery")).toBe(true);
    expect(isPasswordRecoveryLink("#type=invite&access_token=test")).toBe(true);
    expect(isPasswordRecoveryLink("#type=signup")).toBe(false);
    expect(isPasswordRecoveryLink("")).toBe(false);
  });
});