'use client';

// app/_components/Embroidery/EmbroiderySection.js
// ─────────────────────────────────────────────────────────────────────────────
// واجهة التطريز في صفحة المنتج: زر مطوي → bottom sheet (جوال) / modal (كمبيوتر)
// → كرت ملخّص. التعريف والتحقق والسعر كلها من lib/embroidery — هنا عرض فقط.
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import {
  EMBROIDERY_PRICE,
  EMBROIDERY_TYPE_CLUSTER,
  EMBROIDERY_TYPE_CUSTOM,
  EMBROIDERY_IMAGE_TYPES,
  HEALTH_CLUSTERS,
  HEALTH_HOLDING_NAME,
  HEALTH_HOLDING_MARK,
  clusterEnglishName,
  validateEmbroidery,
  embroiderySummary,
} from '@/lib/embroidery';
import { uploadEmbroideryImage, UploadError } from '@/lib/uploadEmbroideryImage';

const EMPTY_DRAFT = { type: '', cluster: '', imageUrl: '', text: '', notes: '' };

// ─── نِسَب قفل الشعار — مقيسة من صورة التطريز الفعلية ─────────────────────
// في المرجع: العلامة مربّعة، ضلعها ≈ 0.54 من عرض الكتابة و≈ 1.8 من ارتفاعها،
// والسطران العربي والإنجليزي بنفس العرض بالضبط (تطويل العربي)، والسطر الثالث
// محاذى لليمين لا في النص. كل شي في SVG واحد عشان النِسَب ما تنفك أبداً.
const TEXT_W = 200;  // أقصى عرض متاح للكتابة — العرض الفعلي يُحسب لكل تجمّع

// الأحجام ثابتة لكل التجمعات كما في الشعار الرسمي: اسم قصير واسم طويل بنفس
// حجم الخط. 17 أكبر حجم يسع أطول اسم بخط المعاينة (IBM Plex Sans Arabic)،
// و12.6 يعطي تفاوتاً 1.35 — نفس تفاوت الشعار الرسمي.
//
// والعرض ليس ثابتاً للجميع: كل تجمّع له عرضه، والسطران يتساويان مع بعضهما
// عند أعرضهما طبيعياً — كما في لوحات health.sa حيث «الأحساء» أضيق من
// «الرياض الثالث». تثبيت عرض واحد للجميع كان يفرض كشيدة وتباعداً مبالغين.
const AR_FONT = 17;
const EN_FONT = 12.6;

// خطوط الأساس داخل كتلة الكتابة، ثم ارتفاع الكتلة والعلامة منها
const AR_BASE = 15;
const EN_BASE = 28;
const SUB_BASE = 38;
const TEXT_H = 42;
const MARK = Math.round(TEXT_H * 1.8);  // نفس نسبة المرجع: العلامة ≈ 1.8× ارتفاع الكتابة
const GAP = 10;
const VIEW_W = TEXT_W + GAP + MARK;
const VIEW_H = MARK;
const TEXT_TOP = (VIEW_H - TEXT_H) / 2;

// ─── تطويل العربي بالكَشِيدة ──────────────────────────────────────────────
// الطريقة الصحيحة لتوسيع سطر عربي: إدخال كَشِيدة (ـ) بين الحروف المتصلة،
// لا تمديد الحروف نفسها. lengthAdjust="spacingAndGlyphs" كان يمطّ أشكال
// الحروف فتطلع منتفخة ومشوّهة — الكشيدة تطيل وصلات الخط كما في الشعار.

const TATWEEL = 'ـ';
const isArabicLetter = (ch) => /[ء-ي]/.test(ch);
// حروف لا تتصل بما بعدها، فما تقبل كشيدة خلفها
const NO_FORWARD_JOIN = new Set(['ا', 'أ', 'إ', 'آ', 'د', 'ذ', 'ر', 'ز', 'و', 'ؤ', 'ء', 'ة', 'ى']);

/** مواضع تقبل الكشيدة: حرف متصل يليه حرف عربي. */
function kashidaSlots(text) {
  const slots = [];
  for (let i = 0; i < text.length - 1; i += 1) {
    const current = text[i];
    if (isArabicLetter(current) && !NO_FORWARD_JOIN.has(current) && isArabicLetter(text[i + 1])) {
      slots.push(i);
    }
  }
  // أربعة مواضع متباعدة بدل كل المواضع — تطويلات قليلة طويلة كما في المرجع،
  // لا تباعد موحّد يخلّي الكلمة تبدو مفكّكة.
  if (slots.length <= 4) return slots;
  const step = slots.length / 4;
  return [0, 1, 2, 3].map((n) => slots[Math.floor(step * (n + 0.5))]);
}

function withKashida(text, slots, count) {
  if (!slots.length || count <= 0) return text;
  const per = slots.map((_, i) => Math.floor(count / slots.length) + (i < count % slots.length ? 1 : 0));
  let out = '';
  let s = 0;
  for (let i = 0; i < text.length; i += 1) {
    out += text[i];
    if (s < slots.length && slots[s] === i) {
      out += TATWEEL.repeat(per[s]);
      s += 1;
    }
  }
  return out;
}

/**
 * قفل الشعار: العلامة يميناً، اسم التجمع عربي فوق وإنجليزي تحته بنفس العرض،
 * و«شركة الصحة القابضة» صغيراً محاذى لليمين تحتهما.
 */
function ClusterLockup({ cluster }) {
  const [markFailed, setMarkFailed] = useState(false);
  const english = clusterEnglishName(cluster);

  const arMeasureRef = useRef(null);
  const enMeasureRef = useRef(null);
  const [fit, setFit] = useState({ ar: cluster, width: TEXT_W });

  // القياس على عنصرَي SVG مخفيين: نأخذ العرض الطبيعي للسطرين بحجمهما الثابت،
  // ونساويهما عند أعرضهما — العربي بالكشيدة والإنجليزي بالتباعد.
  useLayoutEffect(() => {
    let cancelled = false;

    const measure = () => {
      const arEl = arMeasureRef.current;
      const enEl = enMeasureRef.current;
      if (cancelled || !arEl || !enEl) return;

      arEl.style.fontSize = `${AR_FONT}px`;
      arEl.textContent = cluster;
      const arNatural = arEl.getComputedTextLength();

      enEl.style.fontSize = `${EN_FONT}px`;
      enEl.textContent = english || '';
      const enNatural = english ? enEl.getComputedTextLength() : 0;

      // عرض هذا التجمّع = أعرض السطرين طبيعياً، بحد أقصى المساحة المتاحة
      const width = Math.min(TEXT_W, Math.max(arNatural, enNatural));

      // العربي أقصر؟ نطوّله بالكشيدة حتى يبلغ العرض دون تجاوزه
      let arText = cluster;
      const slots = kashidaSlots(cluster);
      if (slots.length && arNatural < width - 0.5) {
        let lo = 0;
        let hi = 40;
        while (lo <= hi) {
          const mid = (lo + hi) >> 1;
          const candidate = withKashida(cluster, slots, mid);
          arEl.textContent = candidate;
          if (arEl.getComputedTextLength() <= width) {
            arText = candidate;
            lo = mid + 1;
          } else {
            hi = mid - 1;
          }
        }
      }

      if (!cancelled) setFit({ ar: arText, width });
    };

    measure();
    // الخطوط قد تصل بعد أول قياس فتتغيّر العروض — نعيد القياس عند جاهزيتها
    document.fonts?.ready?.then(measure);

    return () => { cancelled = true; };
  }, [cluster, english]);

  return (
    <div className="embPreview">
      <svg
        className="embPreviewLockup"
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        role="img"
        aria-label={`${cluster} — ${HEALTH_HOLDING_NAME}`}
      >
        {/* نسختان للقياس فقط — خارج الإطار ومخفيتان */}
        <text ref={arMeasureRef} className="embLockupAr" x="0" y="-999" visibility="hidden" />
        <text ref={enMeasureRef} className="embLockupEn" x="0" y="-999" visibility="hidden" />

        {/* الكتابة يسار الـ viewBox والعلامة يمينه. السطور الثلاثة تنتهي عند
            نفس الحافة اليمنى، وعرض السطرين = عرض هذا التجمّع.
            lengthAdjust="spacing" يوزّع ما تبقّى بين الحروف فقط — ما يلمس
            أشكالها إطلاقاً. */}
        <text
          x={TEXT_W - fit.width / 2}
          y={TEXT_TOP + AR_BASE}
          textLength={fit.width}
          lengthAdjust="spacing"
          textAnchor="middle"
          fontSize={AR_FONT}
          className="embLockupAr"
        >
          {fit.ar}
        </text>

        {english && (
          <text
            x={TEXT_W - fit.width / 2}
            y={TEXT_TOP + EN_BASE}
            textLength={fit.width}
            lengthAdjust="spacing"
            textAnchor="middle"
            fontSize={EN_FONT}
            className="embLockupEn"
          >
            {english}
          </text>
        )}

        {/* محاذى لليمين كما في المرجع. مع direction=rtl يصير "start" هو
            الحافة اليمنى — و"end" يعطي عكس المطلوب. */}
        <text
          x={TEXT_W}
          y={TEXT_TOP + SUB_BASE}
          direction="rtl"
          textAnchor="start"
          className="embLockupSub"
        >
          {HEALTH_HOLDING_NAME}
        </text>

        {markFailed ? (
          <circle
            cx={TEXT_W + GAP + MARK / 2}
            cy={VIEW_H / 2}
            r={MARK / 2 - 2}
            className="embLockupMarkFallback"
          />
        ) : (
          <image
            href={HEALTH_HOLDING_MARK}
            x={TEXT_W + GAP}
            y="0"
            width={MARK}
            height={MARK}
            className="embLockupMark"
            onError={() => setMarkFailed(true)}
          />
        )}
      </svg>
    </div>
  );
}

export default function EmbroiderySection({ value, onChange, onUploadingChange }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef(null);

  const summary = embroiderySummary(value);

  // قفل «أضف للسلة» أثناء الرفع — الصفحة الأم تحتاج تعرف
  useEffect(() => {
    onUploadingChange?.(uploading);
  }, [uploading, onUploadingChange]);

  // قفل تمرير الصفحة خلف الـ sheet
  useEffect(() => {
    if (!open) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => { if (e.key === 'Escape' && !uploading) setOpen(false); };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, uploading]);

  const openSheet = () => {
    setDraft(value ? { ...EMPTY_DRAFT, ...value } : EMPTY_DRAFT);
    setProgress(0);
    setOpen(true);
  };

  const closeSheet = () => {
    if (uploading) return;
    setOpen(false);
  };

  const setField = (key, val) => setDraft((prev) => ({ ...prev, [key]: val }));

  const handleFile = async (file) => {
    if (!file) return;
    setUploading(true);
    setProgress(0);
    try {
      const { url } = await uploadEmbroideryImage(file, setProgress);
      setField('imageUrl', url);
      toast.success('تم رفع الصورة ✅');
    } catch (err) {
      toast.error(err instanceof UploadError ? err.message : 'فشل رفع الصورة');
    } finally {
      setUploading(false);
      setProgress(0);
      // عشان اختيار نفس الملف مرة ثانية يشتغل
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const check = validateEmbroidery(draft);
  const canConfirm = check.valid && !uploading;

  const handleConfirm = () => {
    if (!check.valid) {
      toast.error(check.error);
      return;
    }
    onChange(draft);
    setOpen(false);
  };

  const handleRemove = () => {
    onChange(null);
    toast.success('تم حذف التطريز');
  };

  return (
    <div className="embSection">
      {summary ? (
        <div className="embSummaryCard">
          <div className="embSummaryMain">
            <div className="embSummaryHead">
              <span className="embSummaryTitle">✓ تطريز +{summary.price} ر.س</span>
              <div className="embSummaryActions">
                <button type="button" className="embLinkBtn" onClick={openSheet}>تعديل</button>
                <span className="embActionsSep">·</span>
                <button type="button" className="embLinkBtn embLinkDanger" onClick={handleRemove}>حذف</button>
              </div>
            </div>
            <p className="embSummaryDetails">
              {summary.type}{summary.details ? ` · ${summary.details}` : ''}
            </p>
            {summary.notes && <p className="embSummaryNotes">{summary.notes}</p>}
          </div>
          {summary.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={summary.imageUrl} alt="شعار التطريز" className="embSummaryThumb" />
          )}
        </div>
      ) : (
        <button type="button" className="embTrigger" onClick={openSheet}>
          <span className="embTriggerText">
            + أضف تطريز الصحة القابضة أو شعار آخر
          </span>
          <span className="embTriggerBadge">+{EMBROIDERY_PRICE} ر.س</span>
        </button>
      )}

      {open && (
        <div className="embOverlay" onClick={closeSheet} role="presentation">
          <div
            className="embSheet"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="تطريز الشعار"
          >
            <div className="embSheetGrabber" />
            <div className="embSheetHead">
              <h3 className="embSheetTitle">تطريز الشعار</h3>
              <button
                type="button"
                className="embCloseBtn"
                onClick={closeSheet}
                disabled={uploading}
                aria-label="إغلاق"
              >
                ✕
              </button>
            </div>

            <div className="embSheetBody">
              <div className="embTypeGrid">
                <button
                  type="button"
                  className={`embTypeCard ${draft.type === EMBROIDERY_TYPE_CLUSTER ? 'active' : ''}`}
                  onClick={() => setField('type', EMBROIDERY_TYPE_CLUSTER)}
                >
                  <span className="embTypeIcon" aria-hidden="true">✦</span>
                  <span className="embTypeLabel">{EMBROIDERY_TYPE_CLUSTER}</span>
                </button>
                <button
                  type="button"
                  className={`embTypeCard ${draft.type === EMBROIDERY_TYPE_CUSTOM ? 'active' : ''}`}
                  onClick={() => setField('type', EMBROIDERY_TYPE_CUSTOM)}
                >
                  <span className="embTypeIcon" aria-hidden="true">✎</span>
                  <span className="embTypeLabel">{EMBROIDERY_TYPE_CUSTOM}</span>
                </button>
              </div>

              {draft.type === EMBROIDERY_TYPE_CLUSTER && (
                <>
                  <label className="embFieldLabel" htmlFor="embCluster">تجمعك الصحي</label>
                  <select
                    id="embCluster"
                    className="embSelect"
                    value={draft.cluster}
                    onChange={(e) => setField('cluster', e.target.value)}
                  >
                    <option value="">اختر التجمع الصحي</option>
                    {HEALTH_CLUSTERS.map((cluster) => (
                      <option key={cluster.ar} value={cluster.ar}>{cluster.ar}</option>
                    ))}
                  </select>

                  {draft.cluster && <ClusterLockup cluster={draft.cluster} />}
                </>
              )}

              {draft.type === EMBROIDERY_TYPE_CUSTOM && (
                <>
                  <label className="embFieldLabel">صورة الشعار (اختياري)</label>
                  {draft.imageUrl ? (
                    <div className="embUploadedRow">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={draft.imageUrl} alt="الشعار المرفوع" className="embUploadedThumb" />
                      <button
                        type="button"
                        className="embLinkBtn embLinkDanger"
                        onClick={() => setField('imageUrl', '')}
                      >
                        إزالة الصورة
                      </button>
                    </div>
                  ) : (
                    <label className={`embUploadBox ${uploading ? 'busy' : ''}`}>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept={`${EMBROIDERY_IMAGE_TYPES.join(',')},.heic,.heif`}
                        hidden
                        disabled={uploading}
                        onChange={(e) => handleFile(e.target.files?.[0])}
                      />
                      {uploading ? (
                        <>
                          <span className="embUploadTitle">جاري الرفع… {progress}%</span>
                          <span className="embProgressTrack">
                            <span className="embProgressBar" style={{ width: `${progress}%` }} />
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="embUploadTitle">⇪ ارفع صورة</span>
                          <span className="embUploadHint">JPG أو PNG</span>
                        </>
                      )}
                    </label>
                  )}

                  <label className="embFieldLabel" htmlFor="embText">نص التطريز (اختياري)</label>
                  <input
                    id="embText"
                    className="embInput"
                    type="text"
                    maxLength={200}
                    placeholder="مثال: د. سارة · Dr. Sara"
                    value={draft.text}
                    onChange={(e) => setField('text', e.target.value)}
                  />
                </>
              )}

              {draft.type && (
                <>
                  <label className="embFieldLabel" htmlFor="embNotes">ملاحظات (اختياري)</label>
                  <textarea
                    id="embNotes"
                    className="embTextarea"
                    rows={2}
                    maxLength={500}
                    placeholder="ملاحظات إضافية أو توصيات"
                    value={draft.notes}
                    onChange={(e) => setField('notes', e.target.value)}
                  />
                </>
              )}

              {draft.type && !check.valid && !uploading && (
                <p className="embHint">{check.error}</p>
              )}
            </div>

            <div className="embSheetFooter">
              <button
                type="button"
                className="embConfirmBtn"
                onClick={handleConfirm}
                disabled={!canConfirm}
              >
                {uploading ? 'جاري رفع الصورة…' : `تأكيد التطريز (+${EMBROIDERY_PRICE} ر.س)`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
