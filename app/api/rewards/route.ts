import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { getPostgresDialect } from "@/lib/db/postgres";

export async function GET() {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ error: "Autenticação obrigatória." }, { status: 401 });
  }

  let db;
  try {
    db = await getPostgresDialect();
    const rows = await db.query(
      `select id, name, description, cost, type, config, active, created_at
       from rewards
       where active = true
       order by cost asc, name asc`,
    );
    await db.close();

    return NextResponse.json({ rewards: rows });
  } catch (error) {
    await db?.close();
    return NextResponse.json(
      { error: "Não foi possível listar recompensas." },
      { status: 500 },
    );
  }
}
