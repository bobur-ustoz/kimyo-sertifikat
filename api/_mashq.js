// Xatolar bilan ishlash: murabbiy o'quvchi qaysi mavzuning qaysi TURDAGI masalasida adashganini eslab qoladi va
// o'sha turdan qayta so'raydi (ustoz bilan 2026-11-19 da kelishilgan tartib; 2026-12-03 da qurildi).
//
//   xato        -> ochiq xato yoziladi (mavzu + masala turi). Ertasi ertalab shu turdan boshqa analog "Mashq" bo'lib boradi.
//   to'g'ri     -> 3 kundan keyin yana so'raladi, keyin 1 haftadan keyin. Uchalasi to'g'ri bo'lsa xato yopiladi.
//   yana xato   -> hisob qaytadan boshlanadi.
//
// Masala turi topic_example_analogs.tur da turadi; turi yozilmagan savolda xato kuzatilmaydi. Yechim ko'rsatilmaydi:
// o'quvchi faqat qisqa ko'rsatma oladi (xato turi va shu tur tushuntirilgan asl misol), ustoz qarori 2026-12-03.
// "Xato" so'zi o'quvchiga aytilmaydi: "mashq qilish kerak", "qayta ishlash" (agentlar/murabbiy.md).
//
// Ishga tushirish: ertalabki kron ichida, rejaIsh dan keyin (mashqIsh). Jadval: oquvchi_xato
// (supabase/migrations/20261203000000_oquvchi_xato.sql). Jadval hali yo'q bo'lsa hech narsa qilmaydi.

import { yoz } from "./_navbat.js";
import { tayinla, havza, muddatHisob } from "./_vazifa.js";

export const QAYTA_KUN = [0, 3, 7];   // oxirgi xatodan necha kun o'tib so'raladi: darhol, 3 kun, 1 hafta
export const MASHQ_MAX = 5;           // bitta mashqda ko'pi bilan shuncha savol
export const MASHQ_KUN = 2;           // mashq muddati
export const MASHQ_NOM = "Mashq: qayta ishlash";
const DAY = 86400e3;
const ms = (t) => (t ? new Date(t).getTime() : 0);
const kalit = (x) => `${x.topic_id}|${x.tur}`;
const birxil = (a) => [...new Set(a)];

// Qisqa ko'rsatma matni (botda va saytda bir xil). k: { tur, mavzu?, misol? }
export const korsatmaMatn = (k) => `Bu "${k.tur}" turidagi masala.${k.mavzu && k.misol ? ` Shu tur "${k.mavzu}" mavzusining ${k.misol}-misolida tushuntirilgan.` : ""}`;

// Topshirilgan ish bo'yicha xatolar jadvalidagi o'zgarishlar (bazaga tegmaydi).
// ochiq: o'quvchining ochiq xatolari; qs: savollar ({ id, topic_id, tur, example_id }); tafsil: bahola().tafsil.
// -> { yangi: [qator], yangila: [{ id, ...o'zgarish }] }
export function xatoQadam(ochiq, qs, tafsil, now = new Date()) {
  const t = now.getTime(), iso = (x) => new Date(x).toISOString(), guruh = new Map();
  for (const q of qs) {
    const h = tafsil.find((x) => x.id === q.id);
    if (!q.topic_id || !q.tur || !h) continue;
    if (!guruh.has(kalit(q))) guruh.set(kalit(q), { topic_id: q.topic_id, tur: q.tur, xato: [], togri: [] });
    (h.togri ? guruh.get(kalit(q)).togri : guruh.get(kalit(q)).xato).push(q);
  }
  const yangi = [], yangila = [];
  for (const g of guruh.values()) {
    const bor = ochiq.find((o) => o.holat !== "yopiq" && kalit(o) === kalit(g));
    const idlar = [...g.xato, ...g.togri].map((q) => q.id);
    const soralgan = birxil([...(bor?.soralgan || []), ...idlar]);
    if (g.xato.length) {
      const asos = { bosqich: 0, xato_at: iso(t), keyingi_at: iso(t + QAYTA_KUN[0] * DAY), example_id: g.xato[0].example_id || null, soralgan };
      if (bor) yangila.push({ id: bor.id, ...asos, xato_soni: (bor.xato_soni || 1) + 1 });
      else yangi.push({ topic_id: g.topic_id, tur: g.tur, holat: "ochiq", xato_soni: 1, ...asos });
    } else if (bor && ms(bor.keyingi_at) <= t) {                 // qayta so'ralgan va to'g'ri ishlangan
      const b = (bor.bosqich || 0) + 1;
      if (b >= QAYTA_KUN.length) yangila.push({ id: bor.id, holat: "yopiq", bosqich: b, yopilgan_at: iso(t), soralgan });
      else yangila.push({ id: bor.id, bosqich: b, keyingi_at: iso(Math.max(ms(bor.xato_at) + QAYTA_KUN[b] * DAY, t + DAY)), soralgan });
    }
  }
  return { yangi, yangila };
}

// Ish topshirilgach chaqiriladi. Hech qachon xato tashlamaydi: jadval yo'q bo'lsa yoki yozilmasa, topshirish baribir o'tadi.
export async function xatoYoz(db, studentId, qs, natija, { now = new Date() } = {}) {
  try {
    if (!qs.some((q) => q.tur && q.topic_id)) return null;
    const r = await db.from("oquvchi_xato").select("*").eq("student_id", studentId).eq("holat", "ochiq");
    if (r.error) return null;
    const { yangi, yangila } = xatoQadam(r.data || [], qs, natija.tafsil, now);
    if (yangi.length) await db.from("oquvchi_xato").insert(yangi.map((x) => ({ student_id: studentId, ...x }))).select("id");
    for (const { id, ...patch } of yangila) await db.from("oquvchi_xato").update(patch).eq("id", id).select("id");
    return { yangi: yangi.length, yangilandi: yangila.length };
  } catch (e) { console.error("xato yozilmadi:", e.message); return null; }
}

// Vaqti kelgan xatolarga savol tanlaydi: shu mavzu va turdan, iloji bo'lsa o'quvchi hali ko'rmagan analog.
// -> [{ xato, savol }]
export function mashqSavollar(xatolar, pool, now = new Date(), max = MASHQ_MAX) {
  const t = now.getTime(), out = [], olingan = new Set();
  const navbat = xatolar.filter((x) => x.holat !== "yopiq" && ms(x.keyingi_at) <= t).sort((a, b) => ms(a.keyingi_at) - ms(b.keyingi_at));
  for (const x of navbat) {
    if (out.length >= max) break;
    const nomzod = pool.filter((q) => q.topic_id === x.topic_id && q.tur === x.tur && !olingan.has(q.id));
    const soralgan = x.soralgan || [];
    const savol = nomzod.find((q) => !soralgan.includes(q.id))                       // ko'rmagan
      || nomzod.find((q) => q.id !== soralgan[soralgan.length - 1])                  // hech bo'lmasa oxirgisi emas
      || nomzod[0];
    if (!savol) continue;
    olingan.add(savol.id); out.push({ xato: x, savol });
  }
  return out;
}

// Ertalabki ish: vaqti kelgan xatolari bor va qo'lida ochiq ish yo'q o'quvchiga kichik mashq yuboradi.
// -> { oquvchilar, mashq, savol } | { yoq: true }
export async function mashqIsh(db, { now = new Date(), log = (y) => yoz(db, y), ...dep } = {}) {
  const hisob = { oquvchilar: 0, mashq: 0, savol: 0 };
  const r = await db.from("oquvchi_xato").select("*").eq("holat", "ochiq");
  if (r.error) return { yoq: true };
  const t = now.getTime(), xatolar = (r.data || []).filter((x) => ms(x.keyingi_at) <= t);
  if (!xatolar.length) return hisob;
  const ids = birxil(xatolar.map((x) => x.student_id));
  const pr = await db.from("profiles").select("id,full_name,plan,plan_expires_at,is_admin").in("id", ids);
  if (pr.error) throw new Error(pr.error.message);
  const profiles = (pr.data || []).filter((p) => p.plan !== "free" && !p.is_admin && (!p.plan_expires_at || ms(p.plan_expires_at) > t));
  if (!profiles.length) return hisob;
  const band = await db.from("vazifa_topshiriq").select("student_id,holat").in("student_id", profiles.map((p) => p.id)).neq("holat", "topshirilgan");
  const bandlar = new Set((band.data || []).map((b) => b.student_id));
  const pool = await havza(db);
  for (const p of profiles) {
    hisob.oquvchilar++;
    if (bandlar.has(p.id)) continue;                              // qo'lida ish bor: ustiga yuk qo'shilmaydi
    const tanlov = mashqSavollar(xatolar.filter((x) => x.student_id === p.id), pool, now);
    if (!tanlov.length) continue;
    await tayinla(db, { tur: "uyga", nom: MASHQ_NOM, mavzu: "Oldin qiynalgan masalalar", tanlangan: tanlov.map((x) => x.savol), muddat: muddatHisob(MASHQ_KUN, now), profiles: [p], reja: true }, { now, log, ...dep });
    for (const { xato, savol } of tanlov) await db.from("oquvchi_xato").update({ soralgan: birxil([...(xato.soralgan || []), savol.id]) }).eq("id", xato.id).select("id");
    hisob.mashq++; hisob.savol += tanlov.length;
  }
  return hisob;
}

// Ustozga jamlangan ko'rinish: qaysi turdagi masalada nechta o'quvchi adashgan (ochiq xatolar bo'yicha, ko'pidan kamiga).
export async function xatoJamlama(db) {
  const r = await db.from("oquvchi_xato").select("student_id,topic_id,tur,holat,xato_soni");
  if (r.error) return { yoq: true };
  const tp = await db.from("topics").select("id,name");
  const nom = new Map((tp.data || []).map((x) => [x.id, x.name])), by = new Map();
  for (const x of r.data || []) {
    const g = by.get(kalit(x)) || by.set(kalit(x), { mavzu: nom.get(x.topic_id) || "", tur: x.tur, ochiq: new Set(), yopiq: new Set(), xato_soni: 0 }).get(kalit(x));
    (x.holat === "yopiq" ? g.yopiq : g.ochiq).add(x.student_id); g.xato_soni += x.xato_soni || 1;
  }
  return { turlar: [...by.values()].map((g) => ({ mavzu: g.mavzu, tur: g.tur, ochiq: g.ochiq.size, yopilgan: g.yopiq.size, xato_soni: g.xato_soni })).sort((a, b) => b.ochiq - a.ochiq || b.xato_soni - a.xato_soni) };
}

// ---------------------------------------------------------------- o'quvchi sahifasi: "Mashq qilish kerak"

// O'quvchining ochiq mashq turlari. -> { mashqlar: [{ mavzu, tur, misol, keyingi }] } (jadval yo'q bo'lsa bo'sh ro'yxat)
export async function mashqOquvchi(db, userId) {
  const r = await db.from("oquvchi_xato").select("topic_id,tur,example_id,bosqich,keyingi_at").eq("student_id", userId).eq("holat", "ochiq");
  if (r.error || !(r.data || []).length) return { mashqlar: [] };
  const [tp, ex] = await Promise.all([db.from("topics").select("id,name"), db.from("topic_examples").select("id,example_number").in("id", r.data.map((x) => x.example_id).filter(Boolean))]);
  const nom = new Map((tp.data || []).map((x) => [x.id, x.name])), misol = new Map((ex.data || []).map((x) => [x.id, x.example_number]));
  return { mashqlar: r.data.sort((a, b) => ms(a.keyingi_at) - ms(b.keyingi_at)).map((x) => ({ mavzu: nom.get(x.topic_id) || "", tur: x.tur, misol: misol.get(x.example_id) ?? null, bosqich: x.bosqich || 0, keyingi: x.keyingi_at })) };
}

// ---------------------------------------------------------------- kunlik xabar

const ism = (p) => String(p?.full_name || "").trim().split(/\s+/)[0] || "";
const sana = (t) => new Date(ms(t) + 5 * 3600e3).toISOString().slice(0, 10).split("-").reverse().slice(0, 2).join(".");
const STOP = "\n\nBunday xabarlar kerak bo'lmasa, /stop deb yozing.";
const BOSQICH_ISH = { dars: (m) => `"${m}" mavzusining darsini ko'rish`, kirish: () => "kirish testini ishlash (saytda, Vazifalarim bo'limida)" };

// Bitta o'quvchiga bugungi xabar matni (yoki null: aytadigan narsa yo'q).
// kecha: [{ nom, togri, jami }] oxirgi sutkada topshirilgan ishlar; turlar: ochiq mashq turlari nomi;
// ochiq: [{ nom, soni, muddat }] topshirilmagan ishlar; dars: reja bo'yicha bugungi ish (ochiq ish bo'lmasa).
export function kunlikMatn(p, { kecha = [], turlar = [], ochiq = [], dars = null } = {}) {
  if (!kecha.length && !ochiq.length && !dars) return null;
  const q = [ism(p) ? `Assalomu alaykum, ${ism(p)}!` : "Assalomu alaykum!"];
  for (const k of kecha) q.push(`Kecha "${k.nom}" ni topshirdingiz: ${k.togri} / ${k.jami}.`);
  if (turlar.length) q.push(`Yana mashq qilish kerak bo'lgan masala ${turlar.length > 1 ? "turlari" : "turi"}: ${turlar.slice(0, 3).map((t) => `"${t}"`).join(", ")}${turlar.length > 3 ? ` va yana ${turlar.length - 3} ta` : ""}.`);
  if (ochiq.length) q.push(`Bugungi ish: "${ochiq[0].nom}", ${ochiq[0].soni} ta savol${ochiq[0].muddat ? `, muddati ${sana(ochiq[0].muddat)} gacha` : ""}.${ochiq.length > 1 ? ` Undan keyin yana ${ochiq.length - 1} ta ish turibdi.` : ""}`);
  else if (dars) q.push(`Bugungi ish: ${dars}.`);
  else q.push(turlar.length ? "Bugunga yangi ish yo'q. Mashq vaqti kelganda o'zim yuboraman." : "Bugunga yangi ish yo'q.");
  q.push("Tushunmagan joy bo'lsa shu yerga yozing.");
  return q.join(" ") + STOP;
}

// Ertalabki ish (rejaIsh va mashqIsh dan keyin): pullik, Telegramni ulagan va /stop demagan o'quvchiga kuniga ko'pi bilan
// bitta xabar: kechagi natija, mashq qilish kerak bo'lgan turlar, bugungi ish. Bugun allaqachon xabar olgan (yangi vazifa
// yoki murabbiy xabari) o'quvchiga yuborilmaydi. Aytadigan narsa bo'lmasa ham yuborilmaydi.
// send(tg_id, text) -> { ok }.  -> { oquvchilar, yuborildi, yetmadi }
export async function kunlikIsh(db, send, { now = new Date(), log = (y) => yoz(db, y) } = {}) {
  const t = now.getTime(), hisob = { oquvchilar: 0, yuborildi: 0, yetmadi: 0 };
  const pr = await db.from("profiles").select("id,full_name,plan,plan_expires_at,is_admin").neq("plan", "free");
  if (pr.error) throw new Error(pr.error.message);
  const profiles = (pr.data || []).filter((p) => !p.is_admin && (!p.plan_expires_at || ms(p.plan_expires_at) > t));
  if (!profiles.length || !send) return hisob;
  const ids = profiles.map((p) => p.id), bor = (r) => (r.error ? [] : r.data || []);
  const [leads, tops, xatolar, rejalar, topics] = await Promise.all([
    db.from("sotuv_leads").select("tg_id,linked_user_id,remind,last_nudge_at").in("linked_user_id", ids).then(bor),
    db.from("vazifa_topshiriq").select("vazifa_id,student_id,holat,togri,jami,topshirilgan_at,tg_xabar_at").in("student_id", ids).then(bor),
    db.from("oquvchi_xato").select("student_id,tur,keyingi_at").eq("holat", "ochiq").in("student_id", ids).then(bor),
    db.from("oquvchi_reja").select("student_id,topic_id,bosqich").in("student_id", ids).then(bor),
    db.from("topics").select("id,name").then(bor),
  ]);
  const vIds = birxil(tops.map((x) => x.vazifa_id));
  const vs = vIds.length ? bor(await db.from("vazifalar").select("id,nom,savollar,muddat,created_at").in("id", vIds)) : [];
  const vBy = new Map(vs.map((v) => [v.id, v])), mavzu = new Map(topics.map((x) => [x.id, x.name]));
  const bugunmi = (x) => x && t - ms(x) < 20 * 3600e3;            // shu ertalabki ishda yoki bugun yuborilgan
  for (const p of profiles) {
    const lead = leads.find((l) => l.linked_user_id === p.id);
    if (!lead || !lead.remind) continue;
    hisob.oquvchilar++;
    const meniki = tops.filter((x) => x.student_id === p.id);
    if (bugunmi(lead.last_nudge_at) || meniki.some((x) => bugunmi(x.tg_xabar_at))) continue;
    const kecha = meniki.filter((x) => x.holat === "topshirilgan" && t - ms(x.topshirilgan_at) < DAY && vBy.has(x.vazifa_id)).map((x) => ({ nom: vBy.get(x.vazifa_id).nom, togri: x.togri, jami: x.jami }));
    const ochiq = meniki.filter((x) => x.holat !== "topshirilgan" && vBy.has(x.vazifa_id)).map((x) => vBy.get(x.vazifa_id)).sort((a, b) => ms(a.muddat) - ms(b.muddat)).map((v) => ({ nom: v.nom, soni: (v.savollar || []).length, muddat: v.muddat }));
    const rj = rejalar.find((x) => x.student_id === p.id);
    const dars = rj && BOSQICH_ISH[rj.bosqich] && (rj.bosqich !== "dars" || mavzu.has(rj.topic_id)) ? BOSQICH_ISH[rj.bosqich](mavzu.get(rj.topic_id)) : null;
    const text = kunlikMatn(p, { kecha, turlar: birxil(xatolar.filter((x) => x.student_id === p.id).map((x) => x.tur)), ochiq, dars });
    if (!text) continue;
    let r = null; try { r = await send(lead.tg_id, text); } catch { r = null; }
    if (!r?.ok) { hisob.yetmadi++; continue; }
    hisob.yuborildi++;
    await db.from("sotuv_leads").update({ last_nudge_at: now.toISOString() }).eq("tg_id", lead.tg_id);
  }
  if (hisob.yuborildi || hisob.yetmadi) await log({ agent: "murabbiy", tur: "ish", sarlavha: `Kunlik xabar: ${hisob.yuborildi} ta yuborildi${hisob.yetmadi ? `, ${hisob.yetmadi} tasi yetmadi` : ""}`, tafsilot: hisob });
  return hisob;
}
