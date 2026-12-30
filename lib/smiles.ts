/**
 * BitRaiz — Sistema de packs de smiles (emojis) desbloqueáveis via loja.
 *
 * Cada pack tem um id, nome, descrição, custo em pontos e a lista de
 * caracteres emoji. Packs são resgatáveis na /loja e, uma vez resgatados,
 * os smiles do pack ficam disponíveis no seletor de emojis do editor.
 *
 * O sistema é extensível: basta adicionar um novo objeto ao array
 * `SMILEY_PACKS` e criar a respetiva recompensa na tabela `rewards`.
 */

export type SmileyPack = {
  id: string;
  name: string;
  description: string;
  cost: number;
  smiles: string[];
};

/** Packs de smiles disponíveis. Adicione aqui novos packs temáticos. */
export const SMILEY_PACKS: SmileyPack[] = [
  {
    id: "pack_camada_zero",
    name: "Pack: Camada Zero",
    description:
      "Smiles temáticos da Camada Zero: fundação e energia para as tuas mensagens.",
    cost: 300,
    smiles: ["🧬", "⚡"],
  },
];

/** Devolve o pack pelo id, ou undefined se não existir. */
export function getSmileyPack(packId: string): SmileyPack | undefined {
  return SMILEY_PACKS.find((p) => p.id === packId);
}

/** Devolve todos os packs. */
export function getAllSmileyPacks(): SmileyPack[] {
  return SMILEY_PACKS;
}

/** Devolve os caracteres smile de um pack. */
export function getPackSmiles(packId: string): string[] {
  const pack = getSmileyPack(packId);
  return pack ? pack.smiles : [];
}

/** Chave de localStorage onde guardamos os ids dos packs desbloqueados. */
export const SMILEY_PACKS_STORAGE_KEY = "bitraiz_smiley_packs";

/** Lê os ids dos packs desbloqueados do localStorage. */
export function getUnlockedSmileyPackIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SMILEY_PACKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.filter((id) => typeof id === "string");
    return [];
  } catch {
    return [];
  }
}

/** Marca um pack como desbloqueado no localStorage. */
export function unlockSmileyPack(packId: string): void {
  if (typeof window === "undefined") return;
  try {
    const current = getUnlockedSmileyPackIds();
    if (current.includes(packId)) return;
    window.localStorage.setItem(
      SMILEY_PACKS_STORAGE_KEY,
      JSON.stringify([...current, packId]),
    );
  } catch {
    // Sem armazenamento: ignora.
  }
}

/** Devolve todos os smiles de todos os packs desbloqueados. */
export function getUnlockedSmileySmiles(): string[] {
  const ids = getUnlockedSmileyPackIds();
  const smiles: string[] = [];
  for (const id of ids) {
    smiles.push(...getPackSmiles(id));
  }
  return smiles;
}
