"use client";

/**
 * BitRaiz — a lista de materiais de um espaço, com acções de gestão.
 *
 * Client component porque precisa de estado (`editing`) e de eventos (cliques
 * em Editar/Apagar). A página (`page.tsx`) continua server component: faz as
 * leituras e passa os dados como props — o `router.refresh()` depois de cada
 * mutação re-executa o server component e a lista atualiza-se.
 *
 * Os botões só aparecem a gestores, mas isso é a interface a ser simpática:
 * a autorização a sério está no armazenamento (`membership` + role), que é
 * verificada em cada pedido. Um botão escondido não é uma permissão negada.
 */

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { SpaceMaterial } from "@/lib/spaces/types";
import MaterialForm from "./MaterialForm";
import styles from "../Espacos.module.css";

type Props = {
  spaceId: string;
  materials: SpaceMaterial[];
  canManage: boolean;
};

export default function SpaceMaterialsClient({
  spaceId,
  materials,
  canManage,
}: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState<SpaceMaterial | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  async function handleDelete(material: SpaceMaterial) {
    if (
      !window.confirm(
        `Apagar "${material.title}"? Esta ação não pode ser desfeita.`,
      )
    ) {
      return;
    }

    setDeleting(material.id);
    try {
      const response = await fetch(`/api/espacos/materiais/${material.id}`, {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ spaceId }),
      });

      if (!response.ok) {
        let detail = "";
        try {
          const payload = await response.json();
          if (payload?.error) detail = ` (${payload.error})`;
        } catch {
          // corpo não é JSON
        }
        window.alert(`Não consegui apagar.${detail}`);
        return;
      }

      // Se o material apagado era o que estava em edição, fecha o form.
      if (editing?.id === material.id) setEditing(null);
      router.refresh();
    } catch {
      window.alert("Não consegui apagar. Verifica a ligação.");
    } finally {
      setDeleting(null);
    }
  }

  return (
    <>
      <h2>Materiais</h2>

      {materials.length === 0 ? (
        <p className="note">Ainda não há materiais publicados neste espaço.</p>
      ) : (
        <ul className={styles.materials}>
          {materials.map((material) => (
            <li
              key={material.id}
              data-draft={!material.published}
              aria-busy={deleting === material.id || undefined}
            >
              <div className={styles.materialHeader}>
                <strong>{material.title}</strong>
                {!material.published && (
                  <span className={styles.badge}>Rascunho</span>
                )}
                {canManage && (
                  <div className={styles.materialActions}>
                    <button
                      type="button"
                      onClick={() => setEditing(material)}
                      disabled={deleting === material.id}
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      className={styles.danger}
                      onClick={() => handleDelete(material)}
                      disabled={deleting === material.id}
                    >
                      {deleting === material.id ? "A apagar…" : "Apagar"}
                    </button>
                  </div>
                )}
              </div>
              <pre className={styles.code}>{material.body}</pre>
            </li>
          ))}
        </ul>
      )}

      {canManage && editing ? (
        <MaterialForm
          key={editing.id}
          spaceId={spaceId}
          material={editing}
          onDone={() => {
            setEditing(null);
            router.refresh();
          }}
          onCancel={() => setEditing(null)}
        />
      ) : null}

      {canManage && !editing ? (
        <MaterialForm
          key="new"
          spaceId={spaceId}
          onDone={() => router.refresh()}
        />
      ) : null}
    </>
  );
}
