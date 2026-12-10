import ptPT from "../../messages/pt-PT.json";
import ptBR from "../../messages/pt-BR.json";
import en from "../../messages/en.json";
import fr from "../../messages/fr.json";
import it from "../../messages/it.json";
import es from "../../messages/es.json";
import type { Locale } from "./routing";

/** Mensagens de todos os idiomas, para o servidor (emails, PDFs, notificações). */
export const MESSAGES: Record<Locale, typeof ptPT> = { "pt-PT": ptPT, "pt-BR": ptBR, en, fr, it, es };
