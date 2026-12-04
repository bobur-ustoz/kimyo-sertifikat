# Uch mavzuga analoglar (2026-12-03). Har savol: (misol raqami, masala turi, savol, [variantlar], to'g'ri indeks, qisqa yechim).
# Ishga tushirilsa <mavzu>_analog.json va ko'rib chiqish uchun ANALOGLAR_KORIB_CHIQISH.md yoziladi. Bazaga HECH NARSA yozmaydi.
import json
M = dict(H=1, C=12, N=14, O=16, Na=23, Mg=24, Al=27, P=31, S=32, Cl=35.5, K=39, Ca=40, Cr=52, Fe=56, Cu=64, Zn=65)
def mr(**k): return sum(M[e] * n for e, n in k.items())
NA = 6.02
def son(mol):  # mol -> "a,bc·10ⁿ"
    x = mol * NA; p = 23
    while x >= 10: x /= 10; p += 1
    while x < 1: x *= 10; p -= 1
    s = f"{x:.4f}".rstrip("0").rstrip(".").replace(".", ",")
    return s + "·10" + str(p).translate(str.maketrans("0123456789", "⁰¹²³⁴⁵⁶⁷⁸⁹"))
def f(x): return (f"{x:.2f}".rstrip("0").rstrip(".")).replace(".", ",")

MM = [
 (1, "Nomdan formula tuzib Mr hisoblash", "Temir(III)-sulfatning nisbiy molekulyar massasini ko'rsating.", [344, 400, 304, 352], 400, f"Fe₂(SO₄)₃: 2·56 + 3·(32 + 64) = {mr(Fe=2,S=3,O=12)}."),
 (2, "Nomdan formula tuzib Mr hisoblash", "Kalsiy nitratning nisbiy molekulyar massasini ko'rsating.", [102, 148, 164, 226], 164, f"Ca(NO₃)₂: 40 + 2·(14 + 48) = {mr(Ca=1,N=2,O=6)}."),
 (3, "Kristallogidrat Mr", "CaCl₂·6H₂O tarkibli kristallogidratning nisbiy molekulyar massasini ko'rsating.", [111, 129, 183, 219], 219, f"CaCl₂ = 111; 6H₂O = 108; jami {f(mr(Ca=1,Cl=2)+108)}."),
 (4, "Kristallogidrat Mr", "MgSO₄·7H₂O tarkibli kristallogidratning nisbiy molekulyar massasini ko'rsating.", [246, 120, 138, 228], 246, f"MgSO₄ = 120; 7H₂O = 126; jami {mr(Mg=1,S=1,O=4)+126}."),
 (5, "Nomdan formula tuzib Mr hisoblash", "Kaliy dixromatning nisbiy molekulyar massasini ko'rsating.", [262, 216, 294, 255], 294, f"K₂Cr₂O₇: 2·39 + 2·52 + 7·16 = {mr(K=2,Cr=2,O=7)}."),
 (6, "Kristallogidrat Mr", "Na₂SO₄·10H₂O tarkibli kristallogidratning nisbiy molekulyar massasini ko'rsating.", [142, 322, 160, 304], 322, f"Na₂SO₄ = 142; 10H₂O = 180; jami {mr(Na=2,S=1,O=4)+180}."),
 (7, "Kristallogidrat Mr", "Al₂(SO₄)₃·18H₂O tarkibli kristallogidratning nisbiy molekulyar massasini ko'rsating.", [342, 360, 648, 666], 666, f"Al₂(SO₄)₃ = 342; 18H₂O = 324; jami {mr(Al=2,S=3,O=12)+324}."),
 (8, "Mr dan noma'lum elementni topish", "X(NO₃)₂·6H₂O tarkibli kristallogidratning nisbiy molekulyar massasi 256 ga teng bo'lsa, noma'lum metallni aniqlang.", ["Ca", "Mg", "Zn", "Cu"], "Mg", "X = 256 − 6·18 − 2·62 = 24. Bu magniy."),
]
def P(n, tur, savol, togri, xato, yechim): return (n, tur, savol, None, togri, yechim, xato)
PR = [
 (1, "Moldan massa", "1,5 mol N₂ – azot gazining massasini (g) hisoblang.", ["21", "42", "28", "84"], "42", "m = n·M = 1,5·28 = 42 g."),
 (2, "Moldan massa", "0,3 mol Ca₃(PO₄)₂ ning massasini (g) hisoblang.", ["62", "31", "124", "93"], "93", f"M = {mr(Ca=3,P=2,O=8)}; m = 0,3·310 = 93 g."),
 (3, "Moldan massa", "0,2 mol Na₂CO₃·10H₂O ning massasini (g) hisoblang.", ["57,2", "28,6", "21,2", "143"], "57,2", f"M = {mr(Na=2,C=1,O=3)+180}; m = 0,2·286 = 57,2 g."),
 (4, "Moldan hajm", "2,5 mol CO₂ – karbonat angidrid gazining hajmini (n.sh, l) aniqlang.", ["22,4", "44,8", "56", "110"], "56", "V = n·22,4 = 2,5·22,4 = 56 l."),
 (5, "Massadan mol", "80 g NaOH – natriy gidroksidning modda miqdorini (mol) hisoblang.", ["4", "1", "0,5", "2"], "2", "n = m/M = 80/40 = 2 mol."),
 (6, "Massadan mol", "26,5 g Na₂CO₃ ning modda miqdorini (mol) hisoblang.", ["0,25", "0,5", "1", "2,5"], "0,25", "M = 106; n = 26,5/106 = 0,25 mol."),
 (7, "Massadan mol", "160 g SO₃ – oltingugurt(VI) oksidining modda miqdorini (mol) aniqlang.", ["2,5", "2", "1", "0,5"], "2", "M = 80; n = 160/80 = 2 mol."),
 (8, "Massadan hajm", "8 g CH₄ – metan gazining hajmini (n.sh, l) aniqlang.", ["22,4", "5,6", "11,2", "44,8"], "11,2", "n = 8/16 = 0,5 mol; V = 0,5·22,4 = 11,2 l."),
 (9, "Hajmdan mol", "67,2 litr (n.sh) C₃H₈ – propan gazining modda miqdorini (mol) aniqlang.", ["1,5", "6", "2", "3"], "3", "n = V/22,4 = 67,2/22,4 = 3 mol."),
 (10, "Hajmdan massa", "11,2 litr (n.sh) SO₂ – oltingugurt(IV) oksidi gazining massasini (g) aniqlang.", ["32", "64", "16", "128"], "32", "n = 11,2/22,4 = 0,5 mol; m = 0,5·64 = 32 g."),
 (11, "Moldan molekulalar soni", "0,5 mol CO₂ – karbonat angidrid tarkibidagi molekulalar sonini toping.", [son(1), son(0.5), son(0.25), son(5)], son(0.5), "N = n·Nₐ = 0,5·6,02·10²³ = 3,01·10²³."),
 (12, "Moldan molekulalar soni", "2 mol HCl – vodorod xlorid tarkibidagi molekulalar sonini toping.", [son(3), son(1), son(2), son(4)], son(2), "N = 2·6,02·10²³ = 1,204·10²⁴."),
 (13, "Massadan molekulalar soni", "132 g CO₂ ning molekulalar sonini toping.", [son(1), son(3), son(2), son(6)], son(3), "n = 132/44 = 3 mol; N = 3·6,02·10²³ = 1,806·10²⁴."),
 (14, "Massadan molekulalar soni", "9,8 g H₃PO₄ – fosfat kislotaning molekulalar sonini toping.", [son(1), son(0.5), son(0.2), son(0.1)], son(0.1), "n = 9,8/98 = 0,1 mol; N = 0,1·6,02·10²³ = 6,02·10²²."),
 (15, "Hajmdan molekulalar soni", "5,6 litr (n.sh) O₂ – kislorod gazida nechta molekula bor?", [son(0.25), son(0.5), son(1), son(2.5)], son(0.25), "n = 5,6/22,4 = 0,25 mol; N = 0,25·6,02·10²³ = 1,505·10²³."),
 (16, "Massadan atomlar soni", "34 g NH₃ – ammiak tarkibidagi atomlar sonini toping.", [son(2), son(6), son(8), son(4)], son(8), "n = 34/17 = 2 mol; bitta molekulada 4 ta atom; 8 mol atom = 4,816·10²⁴."),
 (17, "Massadan atomlar soni", "14,8 g Ca(OH)₂ tarkibidagi atomlar sonini toping.", [son(0.2), son(1), son(0.5), son(2)], son(1), "n = 14,8/74 = 0,2 mol; bitta formula birligida 5 ta atom; 1 mol atom = 6,02·10²³."),
 (18, "Massadan bitta element atomlari soni", "126 g HNO₃ – nitrat kislota tarkibidagi kislorod atomlar sonini toping.", [son(2), son(4), son(3), son(6)], son(6), "n = 126/63 = 2 mol; har molekulada 3 ta O; 6 mol O = 3,612·10²⁴."),
 (19, "Massadan bitta element atomlari soni", "25 g CuSO₄·5H₂O tarkibidagi kislorod atomlar sonini toping.", [son(0.4), son(0.9), son(0.5), son(0.1)], son(0.9), "n = 25/250 = 0,1 mol; 4 + 5 = 9 ta O; 0,9 mol O = 5,418·10²³."),
 (20, "Hajmdan atomlar soni", "11,2 litr (n.sh) NH₃ – ammiak gazida nechta atom bor?", [son(0.5), son(1.5), son(2), son(4)], son(2), "n = 11,2/22,4 = 0,5 mol; har molekulada 4 ta atom; 2 mol atom = 1,204·10²⁴."),
]
T = "ushbu reaksiya tenglamasini davom ettiring"
RT = [
 (1, "Metall va kislota", f"Al + HCl → … {T} va barcha koeffitsiyentlar yig'indisini toping.", [6, 11, 12, 13], 13, "2Al + 6HCl → 2AlCl₃ + 3H₂; 2 + 6 + 2 + 3 = 13."),
 (2, "Metall va kislota", f"Mg + HBr → … {T} va chap tomondagi koeffitsiyentlar yig'indisini toping.", [2, 3, 4, 5], 3, "Mg + 2HBr → MgBr₂ + H₂; chapda 1 + 2 = 3."),
 (3, "Metall va kislota", f"K + HClO₄ → … {T} va barcha koeffitsiyentlar yig'indisini toping.", [4, 5, 6, 7], 7, "2K + 2HClO₄ → 2KClO₄ + H₂; 2 + 2 + 2 + 1 = 7."),
 (4, "Metall va kislota", f"Al + H₂TeO₄ → … {T} va o'ng tomondagi koeffitsiyentlar yig'indisini toping.", [2, 3, 4, 5], 4, "2Al + 3H₂TeO₄ → Al₂(TeO₄)₃ + 3H₂; o'ngda 1 + 3 = 4."),
 (5, "Metall va kislota", f"K + H₃PO₄ → … {T}, chap va o'ng tomondagi koeffitsiyentlar farqini ko'rsating.", [1, 3, 5, 8], 3, "6K + 2H₃PO₄ → 2K₃PO₄ + 3H₂; chapda 8, o'ngda 5; farqi 3."),
 (6, "Metall va kislota", f"Mg + HClO₃ → … {T} va murakkab moddalar oldidagi koeffitsiyentlar yig'indisini aniqlang.", [2, 3, 4, 5], 3, "Mg + 2HClO₃ → Mg(ClO₃)₂ + H₂; murakkab moddalar: 2 + 1 = 3."),
 (7, "Metall va kislota", f"Mg + H₄P₂O₇ → … {T} va barcha koeffitsiyentlar yig'indisini toping.", [4, 5, 6, 7], 6, "2Mg + H₄P₂O₇ → Mg₂P₂O₇ + 2H₂; 2 + 1 + 1 + 2 = 6."),
 (8, "Metall va metallmas (birikish)", f"Ca + N₂ → … {T} va Ca oldidagi koeffitsiyentni aniqlang.", [1, 2, 3, 6], 3, "3Ca + N₂ → Ca₃N₂; Ca oldida 3."),
 (9, "Asos va kislota (neytrallanish)", f"Ba(OH)₂ + H₄P₂O₇ → … {T}, asos va suv oldidagi koeffitsiyentlar yig'indisini toping.", [3, 5, 6, 8], 6, "2Ba(OH)₂ + H₄P₂O₇ → Ba₂P₂O₇ + 4H₂O; 2 + 4 = 6."),
 (10, "Asos va kislota (neytrallanish)", f"Al(OH)₃ + HNO₃ → … {T} va o'ng tomondagi koeffitsiyentlar yig'indisini toping.", [3, 4, 7, 8], 4, "Al(OH)₃ + 3HNO₃ → Al(NO₃)₃ + 3H₂O; o'ngda 1 + 3 = 4."),
 (11, "Asos va kislota (neytrallanish)", f"Mg(OH)₂ + HClO₄ → … {T} va barcha koeffitsiyentlar yig'indisini toping.", [4, 5, 6, 8], 6, "Mg(OH)₂ + 2HClO₄ → Mg(ClO₄)₂ + 2H₂O; 1 + 2 + 1 + 2 = 6."),
 (12, "Asos va kislota (neytrallanish)", f"NaOH + H₂SO₄ → … {T}, tuz va suv oldidagi koeffitsiyentlar yig'indisini toping.", [2, 3, 4, 5], 3, "2NaOH + H₂SO₄ → Na₂SO₄ + 2H₂O; 1 + 2 = 3."),
 (13, "Asos va kislota (neytrallanish)", f"NaOH + H₂C₂O₄ → … {T} va chap tomondagi koeffitsiyentlar yig'indisini toping.", [2, 3, 4, 5], 3, "2NaOH + H₂C₂O₄ → Na₂C₂O₄ + 2H₂O; chapda 2 + 1 = 3."),
 (14, "Kislotali oksid va suv", f"N₂O₅ + H₂O → … {T} va barcha koeffitsiyentlar yig'indisini toping.", [2, 3, 4, 5], 4, "N₂O₅ + H₂O → 2HNO₃; 1 + 1 + 2 = 4."),
 (15, "Kislotali oksid va suv", f"P₂O₃ + H₂O → … {T} va chap tomondagi koeffitsiyentlar yig'indisini toping.", [2, 3, 4, 6], 4, "P₂O₃ + 3H₂O → 2H₃PO₃; chapda 1 + 3 = 4."),
 (16, "Metall va tuz (o'rin olish)", f"Cu + AgNO₃ → … {T} va oddiy moddalar oldidagi koeffitsiyentlar yig'indisini aniqlang.", [2, 3, 4, 5], 3, "Cu + 2AgNO₃ → Cu(NO₃)₂ + 2Ag; oddiy moddalar: 1 + 2 = 3."),
 (17, "Metall va tuz (o'rin olish)", f"Mg + AlCl₃ → … {T} va murakkab moddalar oldidagi koeffitsiyentlar yig'indisini aniqlang.", [3, 4, 5, 6], 5, "3Mg + 2AlCl₃ → 3MgCl₂ + 2Al; murakkab moddalar: 2 + 3 = 5."),
 (18, "Metall va tuz (o'rin olish)", f"Al + AgNO₃ → … {T} va barcha koeffitsiyentlar yig'indisini toping.", [5, 6, 8, 9], 8, "Al + 3AgNO₃ → Al(NO₃)₃ + 3Ag; 1 + 3 + 1 + 3 = 8."),
 (19, "Metall va kislota", f"Al + HBr → … {T}, chap va o'ng tomondagi koeffitsiyentlar farqini ko'rsating.", [1, 2, 3, 5], 3, "2Al + 6HBr → 2AlBr₃ + 3H₂; chapda 8, o'ngda 5; farqi 3."),
 (20, "Metall va kislota", f"Mg + H₃PO₄ → … {T} va oddiy moddalar oldidagi koeffitsiyentlar yig'indisini aniqlang.", [3, 4, 5, 6], 6, "3Mg + 2H₃PO₄ → Mg₃(PO₄)₂ + 3H₂; oddiy moddalar: 3 + 3 = 6."),
]
md = ["# Analoglar: ko'rib chiqish uchun (2026-12-03)", "", "Bazaga yozilmagan. Har savol yonida masala turi va to'g'ri javob.", ""]
for nom, fayl, rows in [("Molekulyar massa", "molekulyar_massa", MM), ("Proporsiya", "proporsiya", PR), ("Reaksiya turlari", "reaksiya_turlari", RT)]:
    out = []; md += [f"## {nom}", "", "| № | Masala turi | Savol | A | B | C | D | Javob |", "|---|---|---|---|---|---|---|---|"]
    for n, tur, savol, var, togri, yech in rows:
        var = [str(v) for v in var]; togri = str(togri)
        assert var.count(togri) == 1 and len(set(var)) == 4, (nom, n, var, togri)
        h = "ABCD"[var.index(togri)]
        out.append(dict(example_number=n, tur=tur, analog_savol=savol + "\n" + "\n".join(f"{'ABCD'[i]}) {v}" for i, v in enumerate(var)), analog_yechim=yech, analog_javob=f"{h}) {togri}"))
        md.append(f"| {n} | {tur} | {savol} | " + " | ".join(var) + f" | **{h}** |")
    md.append(""); json.dump(out, open(f"{fayl}_analog.json", "w"), ensure_ascii=False, indent=1)
    print(nom, len(out), "javob harflari:", "".join(o["analog_javob"][0] for o in out))
open("ANALOGLAR_KORIB_CHIQISH.md", "w").write("\n".join(md))
