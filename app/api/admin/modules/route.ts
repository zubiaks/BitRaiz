/**
 * BitRaiz — Endpoint de consulta dos módulos disponíveis no painel /admin.
 */

import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getAvailableAdminModules } from "@/lib/admin/modules";
import { subjectFromAuthUser } from "@/lib/forum/access";
import { getForumDirectoryTree } from "@/lib/forum/directory";

export async function GET() {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Autenticação obrigatória." },
      { status: 401 },
    );
  }

  const subject = subjectFromAuthUser(user);
  const modules = getAvailableAdminModules(subject);

  if (modules.length === 0) {
    return NextResponse.json(
      { error: "Sem permissão para aceder ao painel de administração." },
      { status: 403 },
    );
  }

  const tree = getForumDirectoryTree(user);

  return NextResponse.json({
    role: subject.role,
    modules,
    areaCount: tree.length,
  });
}
