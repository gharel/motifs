// Contrat d’un écran : afficher (à chaque changement d’adresse) et quitter (en partant).

export interface Vue {
  afficher(section: HTMLElement, params: string[], requete: URLSearchParams): void | Promise<void>;
  quitter?(): void;
}
