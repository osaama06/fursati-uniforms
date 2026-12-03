'use client';

// app/_components/QuickBuy/OptionRow.js
// ─────────────────────────────────────────────────────────────────────────────
// صف اختيار واحد: عنوان + اسم الخيار المختار بجانبه + أزرار.
// يخدم خصائص الـ variations غير اللونية والحقول المخصصة (buttons/radio/
// select/checkbox) بنفس الشكل بالضبط.
//
// state لكل خيار:
//   'ok'       عادي
//   'struck'   مشطوب لكنه قابل للضغط (يلغي الاختيار المتعارض)
//   'disabled' غير متوفر في أي تركيبة
// ─────────────────────────────────────────────────────────────────────────────

export default function OptionRow({
  title,
  options = [],
  selectedValue,
  selectedLabel,
  onSelect,
  multi = false,
}) {
  if (!options.length) return null;

  const selectedValues = multi
    ? (Array.isArray(selectedValue) ? selectedValue : [])
    : (selectedValue ? [selectedValue] : []);

  // اسم الخيار المختار بجانب العنوان
  const shown =
    selectedLabel !== undefined
      ? selectedLabel
      : selectedValues.join('، ');

  return (
    <div className="qb-row">
      <h3 className="qb-row-title">
        {title}
        {shown ? <>: <span className="qb-row-value">{shown}</span></> : null}
      </h3>

      <div className="qb-options">
        {options.map((opt) => {
          const state = opt.state || 'ok';
          const isSelected = selectedValues.includes(opt.value);
          const isDisabled = state === 'disabled';

          return (
            <button
              key={opt.value}
              type="button"
              className={`qb-option ${isSelected ? 'selected' : ''} ${state !== 'ok' ? state : ''}`}
              onClick={() => { if (!isDisabled) onSelect(opt.value, opt); }}
              disabled={isDisabled}
              aria-pressed={isSelected}
              title={state === 'ok' ? undefined : `${opt.label} — غير متوفر`}
            >
              {multi && isSelected ? '✓ ' : ''}
              {opt.label}
              {opt.suffix ? <span className="qb-option-suffix">{opt.suffix}</span> : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
