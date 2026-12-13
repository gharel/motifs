// Ajout depuis un fichier (spec 030) : ce qui sera nouveau et ce qui sera mis à jour.

export interface Bilan {
  nouveaux: number;
  misAJour: number;
}

export function bilanAjout(existants: Iterable<string>, ajoutes: readonly { id: string }[]): Bilan {
  const deja = new Set(existants);
  const vus = new Set<string>();
  let nouveaux = 0;
  let misAJour = 0;
  for (const { id } of ajoutes) {
    if (vus.has(id)) continue;
    vus.add(id);
    if (deja.has(id)) misAJour++;
    else nouveaux++;
  }
  return { nouveaux, misAJour };
}
