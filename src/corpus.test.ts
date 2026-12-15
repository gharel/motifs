import { describe, expect, it } from "vitest";
import { numeroter } from "./corpus";
import type { MonMotif } from "./types";

const p = (id: string, cree: string, num?: number) => ({ id, cree, num }) as MonMotif;

describe("numérotation des motifs personnels", () => {
  it("garde les numéros existants et donne max + 1 aux autres, dans l’ordre de création", () => {
    const liste = [p("a", "2026-02-01", 5), p("b", "2026-03-01"), p("c", "2026-01-01")];
    const changes = numeroter(liste);
    expect(liste.map((m) => m.num)).toEqual([5, 7, 6]);
    expect(changes.map((m) => m.id)).toEqual(["c", "b"]);
  });
  it("renumérote un doublon sans toucher au premier", () => {
    const liste = [p("a", "1", 2), p("b", "2", 2)];
    numeroter(liste);
    expect(liste.map((m) => m.num)).toEqual([2, 3]);
  });
});
