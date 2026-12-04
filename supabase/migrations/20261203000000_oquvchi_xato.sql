-- Xatolar bilan ishlash (api/_mashq.js): o'quvchi qaysi mavzuning qaysi TURDAGI masalasida adashganini eslab qoladi.
-- Tartib (ustoz bilan 2026-11-19 da kelishilgan, 2026-12-03 da qurilgan): xatodan keyin shu turdan analog,
-- 3 kun va 1 haftadan keyin yana so'raladi; hammasi to'g'ri bo'lsa xato yopiladi, adashsa qaytadan boshlanadi.
-- Jadvalga faqat server (service role) kiradi: RLS yoqilgan, siyosat yo'q.

-- Dars misoli analogining masala turi (masalan "Kristallogidrat Mr"). Bo'sh bo'lsa xato kuzatilmaydi.
alter table topic_example_analogs add column if not exists tur text;

create table if not exists oquvchi_xato (
  id          bigint generated always as identity primary key,
  student_id  uuid not null references auth.users(id) on delete cascade,
  topic_id    uuid not null references topics(id) on delete cascade,
  tur         text not null,                                   -- masala turi
  example_id  uuid,                                            -- shu tur tushuntirilgan asl misol (qisqa ko'rsatma uchun)
  holat       text not null default 'ochiq' check (holat in ('ochiq','yopiq')),
  bosqich     int  not null default 0,                         -- 0: darhol analog, 1: 3 kundan keyin, 2: 1 haftadan keyin
  xato_soni   int  not null default 1,
  soralgan    jsonb not null default '[]',                     -- shu xato bo'yicha berilgan savollar (takrorlamaslik uchun)
  xato_at     timestamptz not null default now(),              -- oxirgi marta adashgan vaqti
  keyingi_at  timestamptz not null default now(),              -- qachondan boshlab qayta so'rash mumkin
  yopilgan_at timestamptz,
  created_at  timestamptz not null default now()
);
create unique index if not exists oquvchi_xato_ochiq on oquvchi_xato (student_id, topic_id, tur) where holat = 'ochiq';
create index if not exists oquvchi_xato_navbat on oquvchi_xato (holat, keyingi_at);
alter table oquvchi_xato enable row level security;
