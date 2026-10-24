"""Expected values for the evaluation scenarios, computed outside the application.

Uses only the formulas and reference values documented in docs/cenarios-teste/cenarios-avaliacao.md.
Run: python3 docs/cenarios-teste/expected_values.py
"""

DEPTH_CM = 20


def indicators(ca, mg, k, al, h_al):
    sb = ca + mg + k
    t = sb + al
    big_t = sb + h_al
    return {"SB": sb, "t": t, "T": big_t, "V": 100 * sb / big_t, "m": 100 * al / t}


def liming(v1, v2, big_t, prnt, cao, mgo, depth=DEPTH_CM):
    if v1 >= v2:
        return {"NC": 0.0, "dCa": 0.0, "dMg": 0.0}
    nc = (v2 - v1) * big_t / prnt * (depth / 20)
    d_ca = nc * 1000 * (cao / 100) * (prnt / 100) / (28.04 * depth)
    d_mg = nc * 1000 * (mgo / 100) * (prnt / 100) / (20.15 * depth)
    return {"NC": nc, "dCa": d_ca, "dMg": d_mg}


def phosphorus(current, target, p2o5, efficiency, depth=DEPTH_CM):
    delta = max(0.0, target - current)
    p_kg = delta * 0.1 * depth
    oxide = p_kg * 2.2914
    return {"P": p_kg, "P2O5": oxide, "dose": oxide / (p2o5 / 100) / (efficiency / 100)}


def potassium(current, target, k2o, efficiency, depth=DEPTH_CM):
    delta = max(0.0, target - current)
    k_kg = delta * 39.098 * depth
    oxide = k_kg * 1.2046
    return {"K": k_kg, "K2O": oxide, "dose": oxide / (k2o / 100) / (efficiency / 100)}


def gypsum(clay, product_ca, product_s, reference_ca=17):
    dose = 50 * clay * reference_ca / product_ca
    return {"NG": 50 * clay, "dose": dose, "Ca": dose * product_ca / 100, "S": dose * product_s / 100}


def show(label, values):
    print(label, {key: round(value, 6) for key, value in values.items()})


if __name__ == "__main__":
    sample = indicators(ca=2.10, mg=1.00, k=0.18, al=0.45, h_al=6.20)
    show("CEN-01 indicators", sample)
    show("CEN-02 K 70.3764 mg/dm3 -> cmolc", {"K": 70.3764 / 390.98})
    show("CEN-03 Mg derived", {"Mg": 3.10 - 2.10})
    for name, prnt, cao, mgo in [("dolomitic", 85, 30, 18), ("calcitic", 90, 42, 4), ("magnesian", 78, 32, 12)]:
        show(f"CEN-07 liming {name}", liming(sample["V"], 70, sample["T"], prnt, cao, mgo))
    lime = liming(sample["V"], 70, sample["T"], 85, 30, 18)
    n = lime["dCa"] + lime["dMg"]
    after = indicators(ca=2.10 + lime["dCa"], mg=1.00 + lime["dMg"], k=0.30, al=max(0, 0.45 - n), h_al=max(0, 6.20 - n))
    show("CEN-08 scenario after dolomitic lime and K raised to 0.30", {**after, "N": n, "Al": max(0, 0.45 - n), "H+Al": 6.20 - n})
    show("CEN-09 liming not needed", liming(72, 70, 9.48, 85, 30, 18))
    show("CEN-10 P triple superphosphate", phosphorus(6.4, 10, 46, 30))
    show("CEN-10 P single superphosphate", phosphorus(6.4, 10, 18, 30))
    show("CEN-11 K potassium chloride", potassium(0.18, 0.30, 60, 70))
    show("CEN-11 K potassium sulfate", potassium(0.18, 0.30, 50, 70))
    show("CEN-12 P already at target", phosphorus(12, 10, 46, 30))
    show("CEN-13 gypsum agricultural", gypsum(42, 17, 14))
    show("CEN-13 gypsum high purity", gypsum(42, 20, 16))
