import { describe, expect, it } from "vitest";
import { ageBand, ageOn, isAdult, parseIsoDate } from "@/lib/age";
import { mapAuthError, safeNextPath, signUpSchema } from "@/lib/auth/schemas";

describe("idade", () => {
  const ref = new Date(2026, 11, 9); // 9/12/2026

  it("calcula a idade completa", () => {
    expect(ageOn(new Date(1977, 4, 20), ref)).toBe(49);
    expect(ageOn(new Date(2008, 11, 9), ref)).toBe(18);
    expect(ageOn(new Date(2008, 11, 10), ref)).toBe(17);
  });

  it("18 anos é o mínimo", () => {
    expect(isAdult(new Date(2008, 11, 9), ref)).toBe(true);
    expect(isAdult(new Date(2008, 11, 10), ref)).toBe(false);
  });

  it("rejeita datas inválidas", () => {
    expect(parseIsoDate("2026-02-30")).toBeNull();
    expect(parseIsoDate("30/02/2026")).toBeNull();
    expect(parseIsoDate("1977-05-20")).toEqual(new Date(1977, 4, 20));
  });

  it("faixa etária (o que pode sair para serviços externos)", () => {
    expect(ageBand(49)).toBe("45-49");
    expect(ageBand(38)).toBe("<40");
    expect(ageBand(70)).toBe("65+");
  });
});

describe("registo", () => {
  const base = { name: "Ana", email: "ana@exemplo.pt", password: "segura123", terms: "on" };

  it("aceita uma mulher adulta", () => {
    expect(signUpSchema.safeParse({ ...base, birthDate: "1977-05-20" }).success).toBe(true);
  });

  it("recusa menores de 18 anos", () => {
    const today = new Date();
    const minor = `${today.getFullYear() - 17}-01-01`;
    const r = signUpSchema.safeParse({ ...base, birthDate: minor });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].message).toBe("underAge");
  });

  it("exige aceitar os termos", () => {
    const r = signUpSchema.safeParse({ ...base, birthDate: "1977-05-20", terms: null });
    expect(r.error?.issues[0].message).toBe("termsRequired");
  });

  it("palavra-passe com pelo menos 8 caracteres", () => {
    const r = signUpSchema.safeParse({ ...base, birthDate: "1977-05-20", password: "curta" });
    expect(r.error?.issues[0].message).toBe("passwordShort");
  });

  it("traduz erros do Supabase", () => {
    expect(mapAuthError("invalid_credentials")).toBe("invalidCredentials");
    expect(mapAuthError("user_already_exists")).toBe("emailTaken");
    expect(mapAuthError("algo_novo")).toBe("generic");
  });

  it("só redireciona para caminhos internos", () => {
    expect(safeNextPath("/hoje")).toBe("/hoje");
    expect(safeNextPath("//malicioso.com")).toBe("/hoje");
    expect(safeNextPath("https://malicioso.com")).toBe("/hoje");
    expect(safeNextPath("/\\malicioso.com")).toBe("/hoje");
  });
});
