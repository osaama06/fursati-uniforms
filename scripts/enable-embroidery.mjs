#!/usr/bin/env node
// scripts/enable-embroidery.mjs
// ─────────────────────────────────────────────────────────────────────────────
// يفعّل (أو يعطّل) التطريز على منتجات ووكومرس، ويحذف حقول التطريز القديمة من
// custom_product_fields_json مع إبقاء بقية الحقول كما هي.
//
// آمن افتراضياً: بلا --apply ما يكتب شي، يطبع قبل/بعد فقط.
// كل تشغيل بـ --apply يأخذ نسخة احتياطية كاملة قبل أول كتابة.
//
//   node scripts/enable-embroidery.mjs --ids=1065,1120            # معاينة
//   node scripts/enable-embroidery.mjs --ids=1065,1120 --apply    # تنفيذ
//   node scripts/enable-embroidery.mjs --ids=1065 --disable --apply
//   node scripts/enable-embroidery.mjs --restore=scripts/backups/<file>.json --apply
//
// تنبيه: الواجهة الحيّة والـ preview يشتركان في نفس ووكومرس. شغّله بعد النشر.
// ─────────────────────────────────────────────────────────────────────────────

import fs from 'node:fs';
import path from 'node:path';

const BACKUP_DIR = 'scripts/backups';
const ENABLED_KEY = 'embroidery_enabled';
const FIELDS_KEY = 'custom_product_fields_json';

// حقول التطريز القديمة اللي تُحذف من الـ JSON. `notes` **ما** هو منها بقصد —
// ملاحظات المنتج العامة تبقى مستقلة عن «ملاحظات التطريز».
const LEGACY_FIELD_KEYS = ['embroidery_image'];

// ─── أدوات ───────────────────────────────────────────────────────────────────

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const value = (name) => {
  const hit = args.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : null;
};

const APPLY = flag('apply');
const DISABLE = flag('disable');

// حذف الحقول القديمة هجرة منفصلة عن مفتاح التفعيل. مع --disable ما نحذف
// أبداً: تعطيل التطريز الجديد ما يعني نزع حقل الرفع القديم من منتج حي.
const KEEP_FIELDS = DISABLE || flag('keep-fields');
const RESTORE = value('restore');
const IDS = (value('ids') || '')
  .split(',')
  .map((s) => parseInt(s.trim(), 10))
  .filter(Number.isInteger);

const c = {
  dim: (s) => `\x1b[2m${s}\x1b[0m`,
  red: (s) => `\x1b[31m${s}\x1b[0m`,
  green: (s) => `\x1b[32m${s}\x1b[0m`,
  yellow: (s) => `\x1b[33m${s}\x1b[0m`,
  bold: (s) => `\x1b[1m${s}\x1b[0m`,
};

function loadEnv() {
  const file = '.env.local';
  if (!fs.existsSync(file)) die(`ما لقينا ${file}`);
  const env = {};
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const i = trimmed.indexOf('=');
    if (i < 0) continue;
    env[trimmed.slice(0, i).trim()] = trimmed.slice(i + 1).trim().replace(/^["']|["']$/g, '');
  }
  for (const key of ['WOO_URL', 'WOO_CONSUMER_KEY', 'WOO_SECRET_KEY']) {
    if (!env[key]) die(`${key} ناقص في .env.local`);
  }
  return env;
}

function die(message) {
  console.error(c.red(`\n✖ ${message}\n`));
  process.exit(1);
}

const env = loadEnv();
const BASE = env.WOO_URL.replace(/\/$/, '');
const AUTH =
  'Basic ' + Buffer.from(`${env.WOO_CONSUMER_KEY}:${env.WOO_SECRET_KEY}`).toString('base64');

async function woo(route, options = {}) {
  const res = await fetch(`${BASE}/wp-json/wc/v3/${route}`, {
    ...options,
    headers: { Authorization: AUTH, 'Content-Type': 'application/json', ...options.headers },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`${res.status} — ${data?.message || 'طلب ووكومرس فشل'}`);
  }
  return data;
}

const metaValue = (product, key) =>
  (product.meta_data || []).find((m) => m?.key === key)?.value;

/** عنصر الميتا بالـ id الأصلي إن وُجد — ووكومرس يحدّث مكانه بدل ما يكرّره. */
function metaEntry(product, key, newValue) {
  const existing = (product.meta_data || []).find((m) => m?.key === key);
  return existing?.id
    ? { id: existing.id, key, value: newValue }
    : { key, value: newValue };
}

/**
 * يحذف حقول التطريز القديمة من الـ JSON ويبقي الباقي بترتيبه.
 * يرجّع null لو ما فيه شي يتغيّر، أو JSON غير صالح (ما نلمسه حينها).
 */
function stripLegacyFields(raw) {
  if (!raw || typeof raw !== 'string' || !raw.trim()) return { changed: false, next: null };

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { changed: false, next: null, invalid: true };
  }
  if (!Array.isArray(parsed)) return { changed: false, next: null, invalid: true };

  const kept = parsed.filter((field) => !LEGACY_FIELD_KEYS.includes(field?.field_key));
  if (kept.length === parsed.length) return { changed: false, next: null };

  return {
    changed: true,
    next: JSON.stringify(kept, null, 2),
    removed: parsed.length - kept.length,
  };
}

function saveBackup(products) {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const file = path.join(BACKUP_DIR, `embroidery-${stamp}.json`);
  const payload = products.map((p) => ({
    id: p.id,
    name: p.name,
    meta_data: p.meta_data || [],
  }));
  fs.writeFileSync(file, JSON.stringify(payload, null, 2));
  return file;
}

// ─── الاسترجاع ───────────────────────────────────────────────────────────────

async function restore() {
  if (!fs.existsSync(RESTORE)) die(`ما لقينا ملف النسخة: ${RESTORE}`);
  const entries = JSON.parse(fs.readFileSync(RESTORE, 'utf8'));
  console.log(c.bold(`\nاسترجاع من ${RESTORE} — ${entries.length} منتج\n`));

  for (const entry of entries) {
    // نرجّع المفتاحين اللي يلمسهما السكربت فقط، بالـ id الأصلي عشان ووكومرس
    // يحدّث العنصر الموجود ولا يضيف عنصراً مكرراً بنفس المفتاح.
    const touched = (entry.meta_data || []).filter(
      (m) => m.key === ENABLED_KEY || m.key === FIELDS_KEY
    );

    if (!touched.length) {
      console.log(`${entry.id} ${c.dim('— ما فيه مفاتيح يلمسها السكربت، تخطّينا')}`);
      continue;
    }

    const payload = touched.map((m) => (m.id ? { id: m.id, key: m.key, value: m.value } : { key: m.key, value: m.value }));
    console.log(`${entry.id} ${entry.name}`);
    for (const m of payload) console.log(c.dim(`   ${m.key} ← ${preview(m.value)}`));

    if (!APPLY) continue;
    try {
      await woo(`products/${entry.id}`, { method: 'PUT', body: JSON.stringify({ meta_data: payload }) });
      console.log(c.green('   ✓ رُجّع'));
    } catch (err) {
      console.log(c.red(`   ✖ فشل: ${err.message}`));
    }
  }

  if (!APPLY) console.log(c.yellow('\nمعاينة فقط — أضف --apply للتنفيذ.\n'));
}

const preview = (v) => {
  const s = String(v ?? '').replace(/\s+/g, ' ');
  return s.length > 70 ? `${s.slice(0, 70)}…` : s;
};

// ─── التشغيل الرئيسي ─────────────────────────────────────────────────────────

async function main() {
  if (RESTORE) return restore();

  if (!IDS.length) {
    die('أعطِ أرقام المنتجات: --ids=1065,1120  (أو --restore=<ملف>)');
  }

  const mode = DISABLE ? 'تعطيل' : 'تفعيل';
  console.log(c.bold(`\n${mode} التطريز — ${IDS.length} منتج ${APPLY ? '' : c.yellow('(معاينة)')}\n`));

  // نجيب الكل أولاً: النسخة الاحتياطية لازم تكون كاملة قبل أول كتابة
  const products = [];
  for (const id of IDS) {
    try {
      products.push(await woo(`products/${id}`));
    } catch (err) {
      console.log(c.red(`${id} ✖ تعذّر الجلب: ${err.message}`));
    }
  }
  if (!products.length) die('ما قدرنا نجيب أي منتج');

  let backupFile = null;
  if (APPLY) {
    backupFile = saveBackup(products);
    console.log(c.dim(`نسخة احتياطية: ${backupFile}\n`));
  }

  let changed = 0;
  let skipped = 0;

  for (const product of products) {
    console.log(c.bold(`${product.id} ${product.name}`));

    const payload = [];

    // ── التفعيل ──
    const currentFlag = metaValue(product, ENABLED_KEY);
    const nextFlag = DISABLE ? '0' : '1';
    if (String(currentFlag ?? '') === nextFlag) {
      console.log(c.dim(`   ${ENABLED_KEY}: ${nextFlag} (بلا تغيير)`));
    } else {
      console.log(`   ${ENABLED_KEY}: ${c.dim(currentFlag ?? 'غير موجود')} → ${c.green(nextFlag)}`);
      payload.push(metaEntry(product, ENABLED_KEY, nextFlag));
    }

    // ── حذف الحقول القديمة من الـ JSON ──
    const raw = metaValue(product, FIELDS_KEY);
    const result = KEEP_FIELDS ? { changed: false } : stripLegacyFields(raw);

    if (KEEP_FIELDS) {
      console.log(c.dim(`   ${FIELDS_KEY}: ما لمسناه (${DISABLE ? '--disable' : '--keep-fields'})`));
    } else if (result.invalid) {
      console.log(c.yellow(`   ⚠ ${FIELDS_KEY} غير صالح — تركناه كما هو`));
    } else if (result.changed) {
      console.log(`   ${FIELDS_KEY}: حذف ${result.removed} حقل (${LEGACY_FIELD_KEYS.join(', ')})`);
      console.log(c.dim(`      قبل: ${preview(raw)}`));
      console.log(c.dim(`      بعد: ${preview(result.next)}`));
      payload.push(metaEntry(product, FIELDS_KEY, result.next));
    } else {
      console.log(c.dim(`   ${FIELDS_KEY}: ما فيه حقول تطريز قديمة`));
    }

    if (!payload.length) {
      console.log(c.dim('   — لا شيء يتغيّر\n'));
      skipped++;
      continue;
    }

    if (!APPLY) {
      console.log(c.yellow('   (معاينة — ما كتبنا شي)\n'));
      continue;
    }

    try {
      await woo(`products/${product.id}`, { method: 'PUT', body: JSON.stringify({ meta_data: payload }) });
      console.log(c.green('   ✓ حُفظ\n'));
      changed++;
    } catch (err) {
      console.log(c.red(`   ✖ فشل الحفظ: ${err.message}\n`));
    }
  }

  console.log(c.bold('─'.repeat(50)));
  if (APPLY) {
    console.log(`${c.green(`${changed} منتج تغيّر`)} · ${skipped} بلا تغيير`);
    console.log(c.dim(`للتراجع: node scripts/enable-embroidery.mjs --restore=${backupFile} --apply`));
  } else {
    console.log(c.yellow('معاينة فقط — ما كُتب شي. أضف --apply للتنفيذ.'));
  }
  console.log('');
}

main().catch((err) => die(err.stack || err.message));
