import test from "node:test";
import assert from "node:assert/strict";
import { xatoQadam, xatoYoz, mashqSavollar, mashqIsh, xatoJamlama, korsatmaMatn, MASHQ_NOM } from "../api/_mashq.js";
import { bahola, oquvchiAmal, natijaEkrani } from "../api/_vazifa.js";

const KUN = (n) => new Date(Date.parse("2026-12-01T04:50:00Z") + n * 86400e3);
function fakeDb(tables, yoq = []) {
  const seq = {};
  const from = (name) => {
    const rows = (tables[name] ||= []), q = { op: "select", f: [] };
    const hit = () => rows.filter((r) => q.f.every((f) => f(r)));
    const run = () => {
      if (yoq.includes(name)) return { data: null, error: { message: `relation "${name}" does not exist` } };
      if (q.op === "insert") { const add = (Array.isArray(q.val) ? q.val : [q.val]).map((r) => ({ id: (seq[name] = (seq[name] || rows.length) + 1), ...(name === "vazifa_topshiriq" ? { holat: "berilgan", javoblar: {} } : {}), ...r })); rows.push(...add); return { data: add, error: null }; }
      if (q.op === "update") { const h = hit(); h.forEach((r) => Object.assign(r, q.val)); return { data: h, error: null }; }
      return { data: hit(), error: null };
    };
    const api = {
      select() { return api; }, limit() { return api; }, order() { return api; },
      insert(v) { q.op = "insert"; q.val = v; return api; }, update(v) { q.op = "update"; q.val = v; return api; },
      eq(k, v) { q.f.push((r) => r[k] === v); return api; }, neq(k, v) { q.f.push((r) => r[k] !== v); return api; },
      in(k, vs) { q.f.push((r) => vs.includes(r[k])); return api; },
      then(a, b) { return Promise.resolve(run()).then(a, b); },
    };
    return api;
  };
  return { from, tables };
}
const Q = (id, tur, topic = "t1") => ({ id, topic_id: topic, tur, example_id: id, correct_option: "A" });
const taf = (o) => Object.entries(o).map(([id, togri]) => ({ id, togri }));

test("xatoQadam: xato yangi ochiq xato ochadi; turi yo'q savol kuzatilmaydi", () => {
  const r = xatoQadam([], [Q("e1", "Kristallogidrat"), Q("e2", "Kristallogidrat"), Q("e3", "Nomdan Mr"), { id: "v1", correct_option: "A" }], taf({ e1: false, e2: true, e3: true, v1: false }), KUN(0));
  assert.equal(r.yangi.length, 1); assert.equal(r.yangila.length, 0);
  assert.deepEqual({ tur: r.yangi[0].tur, bosqich: r.yangi[0].bosqich, example_id: r.yangi[0].example_id, soralgan: r.yangi[0].soralgan }, { tur: "Kristallogidrat", bosqich: 0, example_id: "e1", soralgan: ["e1", "e2"] });
  assert.equal(r.yangi[0].keyingi_at, KUN(0).toISOString());
});

test("xatoQadam: to'g'ri javoblar 3 kun va 1 haftaga suradi, uchinchisida yopadi; yana xato qaytadan boshlaydi", () => {
  let x = { id: 1, holat: "ochiq", topic_id: "t1", tur: "K", bosqich: 0, xato_soni: 1, soralgan: ["e1"], xato_at: KUN(0).toISOString(), keyingi_at: KUN(0).toISOString() };
  const qadam = (kun, togri, id = "e2") => { const r = xatoQadam([x], [Q(id, "K")], taf({ [id]: togri }), KUN(kun)); if (r.yangila[0]) x = { ...x, ...r.yangila[0] }; return r; };
  qadam(1, true);
  assert.equal(x.bosqich, 1); assert.equal(x.keyingi_at, KUN(3).toISOString());
  assert.equal(qadam(2, true).yangila.length, 0, "vaqti kelmagan to'g'ri javob hisobga kirmaydi");
  qadam(3, true);
  assert.equal(x.bosqich, 2); assert.equal(x.keyingi_at, KUN(7).toISOString());
  qadam(7, false, "e3");
  assert.deepEqual({ b: x.bosqich, n: x.xato_soni, h: x.holat }, { b: 0, n: 2, h: "ochiq" });
  assert.ok(x.soralgan.includes("e3"));
  qadam(8, true); qadam(11, true); qadam(15, true);
  assert.equal(x.holat, "yopiq");
});

test("mashqSavollar: vaqti kelgan xatoga shu mavzu va turdan, ko'rilmagan analog; ko'pi bilan max", () => {
  const pool = [Q("e1", "K"), Q("e2", "K"), Q("e3", "N"), Q("x1", "K", "t2")];
  const xatolar = [{ id: 1, topic_id: "t1", tur: "K", soralgan: ["e1"], keyingi_at: KUN(0).toISOString() }, { id: 2, topic_id: "t1", tur: "N", soralgan: ["e3"], keyingi_at: KUN(0).toISOString() }, { id: 3, topic_id: "t2", tur: "K", soralgan: [], keyingi_at: KUN(5).toISOString() }];
  const r = mashqSavollar(xatolar, pool, KUN(1));
  assert.deepEqual(r.map((x) => [x.xato.id, x.savol.id]), [[1, "e2"], [2, "e3"]]);   // N turida boshqa analog yo'q: o'zi qayta beriladi
  assert.equal(mashqSavollar(xatolar, pool, KUN(1), 1).length, 1);
});

function baza() {
  const ex = ["e1", "e2", "e3"].map((id, i) => ({ id, topic_id: "t1", example_number: i + 1 }));
  return {
    topics: [{ id: "t1", name: "Molekulyar massa" }], topic_examples: ex,
    topic_example_analogs: [{ example_id: "e1", tur: "Kristallogidrat Mr" }, { example_id: "e2", tur: "Kristallogidrat Mr" }, { example_id: "e3", tur: "Nomdan Mr" }].map((r) => ({ ...r, analog_savol: `${r.example_id} savol A) 1; B) 2; C) 3; D) 4`, analog_javob: "A) 1" })),
    analog_questions: [], questions: [],
    profiles: [{ id: "ali", full_name: "Ali", plan: "premium" }], sotuv_leads: [{ tg_id: 1, linked_user_id: "ali", remind: true }],
    vazifalar: [{ id: 1, tur: "uyga", nom: "MM: uyga vazifa", mavzu: "MM", savollar: ["e1", "e3"], muddat: KUN(2).toISOString() }],
    vazifa_topshiriq: [{ id: 1, vazifa_id: 1, student_id: "ali", holat: "berilgan", javoblar: {} }], oquvchi_xato: [], log: [],
  };
}

test("topshirish: xato yoziladi, natijada qisqa ko'rsatma chiqadi, ertasi mashq boradi, to'g'ri ishlansa suriladi", async () => {
  const db = fakeDb(baza()), sent = [];
  const r = await oquvchiAmal(db, "ali", { action: "vazifa-topshir", id: 1, javoblar: { e1: "B", e3: "A" } }, { now: KUN(0) });
  assert.equal(r.body.natija.togri, 1);
  assert.equal(r.body.natija.tafsil[0].korsatma, 'Bu "Kristallogidrat Mr" turidagi masala. Shu tur "Molekulyar massa" mavzusining 1-misolida tushuntirilgan.');
  assert.equal(r.body.natija.tafsil[1].korsatma, undefined);
  assert.match(natijaEkrani({ nom: "MM" }, r.body.natija, "https://s").text, /Kristallogidrat Mr/);
  assert.equal(db.tables.oquvchi_xato.length, 1);
  assert.equal(db.tables.oquvchi_xato[0].tur, "Kristallogidrat Mr");

  const dep = { now: KUN(1), site: "https://s", sendDoc: null, pdf: async () => Buffer.from(""), log: async (y) => db.tables.log.push(y), send: async (tg_id, text) => { sent.push(text); return { ok: true }; } };
  assert.deepEqual(await mashqIsh(db, dep), { oquvchilar: 1, mashq: 1, savol: 1 });
  const v = db.tables.vazifalar.at(-1);
  assert.equal(v.nom, MASHQ_NOM); assert.deepEqual(v.savollar, ["e2"]);             // shu turdan, hali ko'rilmagan analog
  assert.match(sent[0], /Mashq: qayta ishlash/);
  assert.deepEqual(await mashqIsh(db, { ...dep, now: KUN(2) }), { oquvchilar: 1, mashq: 0, savol: 0 }, "qo'lida ochiq ish bor: yangi mashq berilmaydi");

  await oquvchiAmal(db, "ali", { action: "vazifa-topshir", id: v.id, javoblar: { e2: "A" } }, { now: KUN(2) });
  assert.equal(db.tables.oquvchi_xato[0].bosqich, 1);
  assert.equal(db.tables.oquvchi_xato[0].keyingi_at, KUN(3).toISOString());
  assert.deepEqual(await mashqIsh(db, { ...dep, now: KUN(2) }), { oquvchilar: 0, mashq: 0, savol: 0 }, "3 kun o'tmagan");
  assert.equal((await mashqIsh(db, { ...dep, now: KUN(3) })).mashq, 1);
  assert.deepEqual((await xatoJamlama(db)).turlar, [{ mavzu: "Molekulyar massa", tur: "Kristallogidrat Mr", ochiq: 1, yopilgan: 0, xato_soni: 1 }]);
});

test("jadval hali yo'q bo'lsa: topshirish o'tadi, mashq va jamlama jim qaytadi", async () => {
  const db = fakeDb(baza(), ["oquvchi_xato"]);
  const r = await oquvchiAmal(db, "ali", { action: "vazifa-topshir", id: 1, javoblar: { e1: "B", e3: "A" } }, { now: KUN(0) });
  assert.equal(r.status, 200);
  assert.deepEqual(await mashqIsh(db), { yoq: true });
  assert.deepEqual(await xatoJamlama(db), { yoq: true });
  assert.equal(await xatoYoz(db, "ali", [Q("e1", "K")], { tafsil: taf({ e1: false }) }), null);
});

test("bahola: turi yo'q savolda ko'rsatma yo'q; korsatmaMatn misolsiz ham ishlaydi", () => {
  assert.deepEqual(bahola([{ id: 1, correct_option: "A" }], { 1: "B" }).tafsil, [{ id: 1, tanlangan: "B", togri_javob: "A", togri: false }]);
  assert.equal(korsatmaMatn({ tur: "Moldan massa" }), 'Bu "Moldan massa" turidagi masala.');
});

import { kunlikMatn, kunlikIsh, mashqOquvchi } from "../api/_mashq.js";

test("kunlikMatn: kechagi natija, mashq turlari va bugungi ish; aytadigan narsa bo'lmasa null", () => {
  assert.equal(kunlikMatn({ full_name: "Ali" }, { turlar: ["K"] }), null);
  const m = kunlikMatn({ full_name: "Ali Valiyev" }, { kecha: [{ nom: "MM: uyga vazifa", togri: 7, jami: 10 }], turlar: ["Kristallogidrat Mr", "Nomdan Mr"], ochiq: [{ nom: "Mashq: qayta ishlash", soni: 2, muddat: "2026-12-05T18:59:00Z" }] });
  assert.match(m, /^Assalomu alaykum, Ali! Kecha "MM: uyga vazifa" ni topshirdingiz: 7 \/ 10\./);
  assert.match(m, /turlari: "Kristallogidrat Mr", "Nomdan Mr"\./);
  assert.match(m, /Bugungi ish: "Mashq: qayta ishlash", 2 ta savol, muddati 05\.12 gacha\./);
  assert.match(m, /\/stop/);
  assert.match(kunlikMatn({}, { dars: '"Valentlik" mavzusining darsini ko\'rish' }), /Bugungi ish: "Valentlik" mavzusining darsini ko'rish\./);
  assert.doesNotMatch(m, /xato/i);
});

test("kunlikIsh: kuniga bitta xabar; bugun vazifa xabari olgan, /stop qilgan va ulanmagan o'quvchiga ketmaydi", async () => {
  const t = baza();
  t.profiles.push({ id: "vali", full_name: "Vali", plan: "premium" }, { id: "guli", full_name: "Guli", plan: "premium" }, { id: "nur", full_name: "Nur", plan: "premium" });
  t.sotuv_leads.push({ tg_id: 2, linked_user_id: "vali", remind: false }, { tg_id: 4, linked_user_id: "nur", remind: true });
  t.vazifa_topshiriq[0] = { ...t.vazifa_topshiriq[0], holat: "topshirilgan", togri: 1, jami: 2, topshirilgan_at: KUN(0.5).toISOString() };
  t.vazifa_topshiriq.push({ id: 2, vazifa_id: 1, student_id: "nur", holat: "berilgan", javoblar: {}, tg_xabar_at: KUN(1).toISOString() });
  t.oquvchi_xato.push({ id: 1, student_id: "ali", topic_id: "t1", tur: "Kristallogidrat Mr", holat: "ochiq", keyingi_at: KUN(1).toISOString() });
  t.oquvchi_reja = [{ student_id: "ali", topic_id: "t1", bosqich: "dars" }];
  const db = fakeDb(t), sent = [];
  const send = async (tg_id, text) => { sent.push({ tg_id, text }); return { ok: true }; };
  const dep = { now: KUN(1), log: async (y) => db.tables.log.push(y) };
  assert.deepEqual(await kunlikIsh(db, send, dep), { oquvchilar: 2, yuborildi: 1, yetmadi: 0 });
  assert.equal(sent.length, 1); assert.equal(sent[0].tg_id, 1);
  assert.match(sent[0].text, /Kecha "MM: uyga vazifa" ni topshirdingiz: 1 \/ 2\./);
  assert.match(sent[0].text, /turi: "Kristallogidrat Mr"\./);
  assert.match(sent[0].text, /Bugungi ish: "Molekulyar massa" mavzusining darsini ko'rish\./);
  assert.equal((await kunlikIsh(db, send, dep)).yuborildi, 0, "ikkinchi marta ketmaydi");
  assert.deepEqual((await mashqOquvchi(db, "ali")).mashqlar.map((m) => [m.mavzu, m.tur]), [["Molekulyar massa", "Kristallogidrat Mr"]]);
  assert.deepEqual(await mashqOquvchi(fakeDb(baza(), ["oquvchi_xato"]), "ali"), { mashqlar: [] });
});
