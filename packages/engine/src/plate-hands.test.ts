import { describe, expect, it } from "vitest";
import { handTitle, plateHands } from "./plate-hands";

const eb = (size: "P" | "M" | "G" | "XG", rows: { kind: string; id: string; qty: number }[]) => plateHands("encebollado", size, rows, ["chifle", "pan"]);
describe("tu plato medido con tu mano", () => {
  it("Encebollado normal con chifles (como el diseño): 1 palma de albacora y 2 puños de yuca y chifles", () => {
    const l = eb("M", [{ kind: "core", id: "core", qty: 1 }, { kind: "component", id: "chifle", qty: 1 }]);
    expect(l.map((x) => [x.hand, x.n])).toEqual([["palma", 1], ["puño", 2]]);
    expect(l[0]!.from).toBe("La albacora"); expect(l[1]!.from).toBe("La yuca, los chifles");
    expect(handTitle(l[1]!)).toEqual({ n: "2", title: "puños de carbohidrato" }); expect(handTitle(l[0]!)).toEqual({ n: "1", title: "palma de proteína" });
  });
  it("crece con el tamaño y con las yapas (albacora extra suma media palma; pan, un puño)", () => {
    const small = eb("P", [{ kind: "component", id: "chifle", qty: 0.5 }]);
    const big = eb("XG", [{ kind: "component", id: "chifle", qty: 1 }, { kind: "component", id: "pan", qty: 1 }, { kind: "extra", id: "albacora", qty: 2 }]);
    expect(small.find((x) => x.hand === "puño")!.n).toBeLessThan(big.find((x) => x.hand === "puño")!.n);
    expect(big.find((x) => x.hand === "palma")!.n).toBe(3); expect(big.find((x) => x.hand === "puño")!.n).toBe(4);
    expect(handTitle({ hand: "puño", n: 1.5, from: "" }).n).toBe("1½");
  });
  it("lo que ya es una parte separada no se cuenta dos veces (seco de pollo: el arroz viene de la parte, no del resto de la ficha)", () => {
    const l = plateHands("seco_pollo", "M", [{ kind: "component", id: "arroz", qty: 2 }, { kind: "component", id: "maduro", qty: 1 }], ["arroz", "maduro", "aguacate"]);
    expect(l.find((x) => x.hand === "puño")!.n).toBe(2.5); expect(l.find((x) => x.hand === "palma")!.n).toBe(1);
  });
  it("un plato sin datos de mano devuelve lista vacía, no inventa", () => expect(plateHands("no_existe", "M", [], [])).toEqual([]));
});
