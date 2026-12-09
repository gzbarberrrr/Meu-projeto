"use server";

import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { isSupabaseConfigured, publicEnv } from "@/lib/env";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import {
  completeProfileSchema,
  emailSchema,
  firstIssue,
  mapAuthError,
  passwordSchema,
  safeNextPath,
  signInSchema,
  signUpSchema,
  TERMS_VERSION,
  type AuthErrorKey,
} from "@/lib/auth/schemas";

export interface AuthFormState {
  error?: AuthErrorKey;
  /** Email para onde foi enviada uma ligação (mostra o ecrã "Vê o teu email"). */
  sentTo?: string;
  done?: boolean;
}

async function localePath(path: string) {
  const locale = await getLocale();
  if (path.startsWith("/api/")) return path;
  return locale === routing.defaultLocale ? path : `/${locale}${path}`;
}

async function callbackUrl(next: string) {
  return `${publicEnv.siteUrl}/auth/callback?next=${encodeURIComponent(await localePath(next))}`;
}

export async function signInWithPassword(_: AuthFormState, formData: FormData): Promise<AuthFormState> {
  if (!isSupabaseConfigured()) return { error: "notConfigured" };
  const parsed = signInSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { error: firstIssue(parsed.error) };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: mapAuthError(error.code) };

  redirect(await localePath(safeNextPath(formData.get("next"))));
}

export async function sendMagicLink(_: AuthFormState, formData: FormData): Promise<AuthFormState> {
  if (!isSupabaseConfigured()) return { error: "notConfigured" };
  const email = emailSchema.safeParse(formData.get("email"));
  if (!email.success) return { error: firstIssue(email.error) };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: email.data,
    // Só entra quem já tem conta: o registo passa pelo formulário (idade e termos).
    options: { shouldCreateUser: false, emailRedirectTo: await callbackUrl(safeNextPath(formData.get("next"))) },
  });
  // Não revelar se o email tem conta: mostramos sempre "Vê o teu email".
  if (error && error.code !== "otp_disabled" && error.code !== "user_not_found") {
    const key = mapAuthError(error.code);
    if (key === "rateLimited" || key === "emailInvalid") return { error: key };
  }
  return { sentTo: email.data };
}

export async function signInWithProvider(formData: FormData) {
  const provider = formData.get("provider");
  if (!isSupabaseConfigured() || (provider !== "google" && provider !== "apple")) {
    redirect(await localePath("/entrar?erro=notConfigured"));
  }
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: await callbackUrl(safeNextPath(formData.get("next"))) },
  });
  if (error || !data.url) redirect(await localePath(`/entrar?erro=${mapAuthError(error?.code)}`));
  redirect(data.url);
}

export async function signUp(_: AuthFormState, formData: FormData): Promise<AuthFormState> {
  if (!isSupabaseConfigured()) return { error: "notConfigured" };
  const parsed = signUpSchema.safeParse({
    name: formData.get("name"),
    birthDate: formData.get("birthDate"),
    email: formData.get("email"),
    password: formData.get("password"),
    terms: formData.get("terms"),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };

  const { name, birthDate, email, password } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: await callbackUrl("/hoje"),
      // Lido pelo gatilho handle_new_user (cria o perfil e regista o consentimento dos termos).
      data: { name, birth_date: birthDate, locale: await getLocale(), terms_version: TERMS_VERSION },
    },
  });
  if (error) return { error: mapAuthError(error.code) };

  if (data.session) redirect(await localePath("/hoje"));
  return { sentTo: email };
}

export async function requestPasswordReset(_: AuthFormState, formData: FormData): Promise<AuthFormState> {
  if (!isSupabaseConfigured()) return { error: "notConfigured" };
  const email = emailSchema.safeParse(formData.get("email"));
  if (!email.success) return { error: firstIssue(email.error) };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email.data, {
    redirectTo: await callbackUrl("/nova-palavra-passe"),
  });
  if (error && mapAuthError(error.code) === "rateLimited") return { error: "rateLimited" };
  return { sentTo: email.data };
}

export async function updatePassword(_: AuthFormState, formData: FormData): Promise<AuthFormState> {
  if (!isSupabaseConfigured()) return { error: "notConfigured" };
  const password = passwordSchema.safeParse(formData.get("password"));
  if (!password.success) return { error: firstIssue(password.error) };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: password.data });
  if (error) return { error: mapAuthError(error.code) };
  return { done: true };
}

export async function completeProfile(_: AuthFormState, formData: FormData): Promise<AuthFormState> {
  if (!isSupabaseConfigured()) return { error: "notConfigured" };
  const parsed = completeProfileSchema.safeParse({ name: formData.get("name"), birthDate: formData.get("birthDate") });

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect(await localePath("/entrar"));

  if (!parsed.success) {
    const key = firstIssue(parsed.error);
    if (key === "underAge") {
      // Conta criada por login social por uma menor: não pode continuar.
      await supabase.auth.signOut();
      try {
        await createServiceClient().auth.admin.deleteUser(auth.user.id);
      } catch {
        // Sem chave de serviço: o perfil fica sem data e nunca passa deste ecrã.
      }
      redirect(await localePath("/menor"));
    }
    return { error: key };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ name: parsed.data.name, birth_date: parsed.data.birthDate })
    .eq("id", auth.user.id);
  if (error) return { error: "generic" };

  // Login social: aceitar os termos acontece neste ecrã.
  await supabase.from("consents").insert({ user_id: auth.user.id, kind: "terms", version: TERMS_VERSION, granted: true });
  redirect(await localePath("/hoje"));
}

export async function signOut() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect(await localePath("/"));
}
