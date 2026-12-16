"use client";

/**
 * BitRaiz — a lista de materiais de um espaço, com ações de gestão.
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

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import MarkdownContent from "@/components/wiki/MarkdownContent";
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
  const formRef = useRef<HTMLDivElement>(null);

  const [editing, setEditing] = useState<SpaceMaterial | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function startEditing(material: SpaceMaterial) {
    setErrorMessage(null);
    setEditing(material);
    // Garante que o utilizador vê o formulário de edição se a lista for longa
    requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }

  async function handleDelete(material: SpaceMaterial) {
    if (
      !window.confirm(
        `Apagar "${material.title}"? Esta ação não pode ser desfeita.`,
      )
    ) {
      return;
    }

    setErrorMessage(null);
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
        setErrorMessage(`Não consegui apagar "${material.title}".${detail}`);
        return;
      }

      // Se o material apagado era o que estava em edição, fecha o form.
      if (editing?.id === material.id) {
        setEditing(null);
      }
      router.refresh();
    } catch {
      setErrorMessage("Não consegui apagar. Verifica a ligação.");
    } finally {
      setDeleting(null);
    }
  }

  return (
    <section aria-labelledby="materiais-heading">
      <h2 id="materiais-heading">Materiais</h2>

      {errorMessage ? (
        <p className="error" role="alert">
          {errorMessage}
        </p>
      ) : null}

      {materials.length === 0 ? (
        <p className="note">Ainda não há materiais publicados neste espaço.</p>
      ) : (
        <ul className={styles.materials}>
          {materials.map((material) => {
            const isDeleting = deleting === material.id;
            const isEditing = editing?.id === material.id;

            return (
              <li
                key={material.id}
                data-draft={!material.published}
                data-editing={isEditing || undefined}
                aria-busy={isDeleting || undefined}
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
                        onClick={() => startEditing(material)}
                        disabled={isDeleting || isEditing}
                      >
                        {isEditing ? "A editar…" : "Editar"}
                      </button>
                      <button
                        type="button"
                        className={styles.danger}
                        onClick={() => handleDelete(material)}
                        disabled={isDeleting}
                      >
                        {isDeleting ? "A apagar…" : "Apagar"}
                      </button>
                    </div>
                  )}
                </div>

                <div className={styles.materialBody}>
                  <MarkdownContent source={material.body} />
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {canManage ? (
        <div ref={formRef}>
          {editing ? (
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
          ) : (
            <MaterialForm
              key="new"
              spaceId={spaceId}
              onDone={() => router.refresh()}
            />
          )}
        </div>
      ) : null}
    </section>
  );
}
