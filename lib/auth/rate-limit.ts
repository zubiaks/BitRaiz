/**
 * BitRaiz — utilitários de rate limit partilhados entre auth e OAuth.
 *
 * Reexporta as funções necessárias para evitar importações dispersas.
 */

import { clientIp } from "@/lib/auth/email-auth";
import { getRateLimitStore } from "@/lib/auth/email-store";
import { hashSecret } from "@/lib/auth/email-challenges";

export { clientIp, getRateLimitStore, hashSecret };
