import Link from "next/link";
import "@/styles/pages/info-pages.css";
import "@/styles/pages/dress-code.css";
import {
  generateBreadcrumbSchema,
  renderSchema,
} from "@/utils/schema";
import {
  DOC,
  UNIFORMS,
  LAB_COAT,
  BADGE_POSITIONS,
  WARMUP_JACKET,
} from "./data";

// ---------------------
// 🟦 Static
// ---------------------
// محتوى مرجعي ثابت — ما يتغير إلا بصدور نسخة جديدة من الوثيقة
export const revalidate = 86400;

const SITE_URL = "https://www.fursatiuniforms.com";
const PAGE_PATH = "/health-holding-dress-code";

// ---------------------
// 🟦 Metadata
// ---------------------
export const metadata = {
  title: "الزي الموحد للصحة القابضة | ألوان السكراب حسب المسمى الوظيفي",
  description:
    "دليل ألوان الزي الموحد المعتمد في الصحة القابضة: أزرق سماوي للأطباء والأخصائيين، كحلي لقيادات التمريض، أزرق ييل للممرضين، وأخضر فاتح للعلاج التنفسي والتعقيم — مع أكواد Pantone والمواصفات.",
  alternates: {
    canonical: PAGE_PATH,
  },
  openGraph: {
    title: "الزي الموحد للصحة القابضة | ألوان السكراب حسب المسمى الوظيفي",
    description:
      "ألوان الزي الموحد المعتمدة في الصحة القابضة لكل مسمى وظيفي، مع أكواد Pantone ومواصفات البلوزة والبنطال.",
    type: "article",
    locale: "ar_SA",
    url: `${SITE_URL}${PAGE_PATH}`,
    siteName: "فرصتي",
  },
};

export default function HealthHoldingDressCodePage() {
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "الرئيسية", url: SITE_URL },
    { name: "الزي الموحد للصحة القابضة", url: `${SITE_URL}${PAGE_PATH}` },
  ]);

  const pageSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "الزي الموحد للصحة القابضة — ألوان السكراب حسب المسمى الوظيفي",
    url: `${SITE_URL}${PAGE_PATH}`,
    inLanguage: "ar-SA",
    description: metadata.description,
    isPartOf: { "@id": `${SITE_URL}/#website` },
    publisher: { "@id": `${SITE_URL}/#organization` },
    about: {
      "@type": "Thing",
      name: "الزي الطبي الموحد في الصحة القابضة",
    },
  };

  return (
    <div className="wp-page-container dress-code">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={renderSchema(breadcrumbSchema)}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={renderSchema(pageSchema)}
      />

      <h1>الزي الموحد للصحة القابضة: ألوان السكراب حسب المسمى الوظيفي</h1>

      {/* فقرة الإجابة المباشرة — مصاغة لتُقتبس في نتائج البحث */}
      <p className="dc-answer">
        تعتمد <strong>الصحة القابضة</strong> أربعة ألوان للزي الطبي الموحد:{" "}
        <strong>الأزرق السماوي</strong> (Pantone 2905 C) للأطباء والصيادلة
        والأخصائيين والفنيين، و<strong>الأزرق الكحلي</strong> (Pantone 2965 C)
        لقيادات التمريض، و<strong>أزرق ييل</strong> (Pantone 294 C) للممرضين
        والممرضات ومساعدي الرعاية، و<strong>الأخضر الفاتح</strong> (Pantone 5575
        C) للعلاج التنفسي والتعقيم المركزي. ويُضاف{" "}
        <strong>البالطو الأبيض</strong> للأطباء والاستشاريين.
      </p>

      <p className="dc-source">
        المصدر: وثيقة «{DOC.title}» الصادرة عن {DOC.issuer} — {DOC.version}،{" "}
        {DOC.date}.
      </p>

      {/* ملخص سريع */}
      <h2>جدول الألوان المعتمدة</h2>
      <div className="dc-table-wrap">
        <table className="dc-table">
          <thead>
            <tr>
              <th>اللون</th>
              <th>كود Pantone</th>
              <th>لمن؟</th>
            </tr>
          </thead>
          <tbody>
            {UNIFORMS.map((u) => (
              <tr key={u.id}>
                <td>
                  <span
                    className="dc-swatch"
                    style={{ background: u.swatch }}
                    aria-hidden="true"
                  />
                  <a href={`#${u.id}`}>
                    {u.name} — {u.nameEn}
                  </a>
                </td>
                <td className="dc-pantone">{u.pantone}</td>
                <td>{u.positions.length} مسمى وظيفي</td>
              </tr>
            ))}
            <tr>
              <td>
                <span
                  className="dc-swatch dc-swatch-white"
                  aria-hidden="true"
                />
                <a href={`#${LAB_COAT.id}`}>
                  {LAB_COAT.name} — {LAB_COAT.nameEn}
                </a>
              </td>
              <td className="dc-pantone">{LAB_COAT.pantone}</td>
              <td>الأطباء والاستشاريون</td>
            </tr>
          </tbody>
        </table>
      </div>

      <p className="dc-note">
        ألوان المربعات أعلاه تقريبية للعرض على الشاشة فقط — المرجع المعتمد عند
        الشراء هو كود Pantone.
      </p>

      {/* أقسام الألوان */}
      {UNIFORMS.map((u) => (
        <section key={u.id} id={u.id} className="dc-section">
          <h2>
            {u.type} {u.name} — {u.nameEn} ({u.pantone})
          </h2>

          <h3>المسميات الوظيفية التي تلبس هذا اللون</h3>
          <ul className="dc-positions">
            {u.positions.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>

          <h3>المواصفات المعتمدة</h3>
          <div className="dc-table-wrap">
            <table className="dc-table">
              <thead>
                <tr>
                  <th />
                  <th>رجالي</th>
                  <th>نسائي</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">البلوزة</th>
                  <td>{u.top.male}</td>
                  <td>{u.top.female}</td>
                </tr>
                <tr>
                  <th scope="row">البنطال</th>
                  <td>{u.trousers.male}</td>
                  <td>{u.trousers.female}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      ))}

      {/* البالطو الأبيض */}
      <section id={LAB_COAT.id} className="dc-section">
        <h2>
          {LAB_COAT.name} — {LAB_COAT.nameEn} ({LAB_COAT.pantone})
        </h2>
        <p>
          يلبسه: <strong>{LAB_COAT.wornBy}</strong>.
        </p>
        <div className="dc-table-wrap">
          <table className="dc-table">
            <thead>
              <tr>
                <th>رجالي</th>
                <th>نسائي</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>{LAB_COAT.design.male}</td>
                <td>{LAB_COAT.design.female}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          <Link href="/labcaot">تصفّح البالطوهات في فرصتي ←</Link>
        </p>
      </section>

      {/* جاكيت التمريض */}
      <section className="dc-section">
        <h2>
          {WARMUP_JACKET.name} — {WARMUP_JACKET.nameEn} (
          {WARMUP_JACKET.pantone})
        </h2>
        <p>{WARMUP_JACKET.design}</p>
      </section>

      {/* شارة المسمى الوظيفي */}
      <section className="dc-section">
        <h2>شارة المسمى الوظيفي (Velcro)</h2>
        <p>
          تشترط الوثيقة وضع شارة لاصقة (Velcro) على{" "}
          <strong>منطقة الصدر الأيمن</strong> من الزي، تبيّن المسمى الوظيفي،
          للمسميات التالية:
        </p>
        <ul className="dc-positions">
          {BADGE_POSITIONS.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </section>

      {/* روابط المنتجات */}
      <section className="dc-section dc-cta">
        <h2>اطلب زيّك المطابق للمواصفات</h2>
        <p>
          في فرصتي تجد سكرابات وبالطوهات بالألوان والمواصفات المعتمدة، مع إمكانية
          تطريز شعار التجمع والمسمى الوظيفي.
        </p>
        <ul className="dc-links">
          <li>
            <Link href="/%d8%aa%d8%b4%d9%83%d9%8a%d9%84%d8%a9-%d8%a7%d9%84%d8%b5%d8%ad%d8%a9-%d8%a7%d9%84%d9%82%d8%a7%d8%a8%d8%b6%d8%a9">
              تشكيلة الصحة القابضة
            </Link>
          </li>
          <li>
            <Link href="/scrubs">جميع السكربات</Link>
          </li>
          <li>
            <Link href="/labcaot">البالطوهات</Link>
          </li>
          <li>
            <Link href="/medical-wear">الأزياء الطبية</Link>
          </li>
        </ul>
      </section>

      <p className="dc-disclaimer">
        هذه الصفحة مرجع تعريفي أعدّته فرصتي نقلاً عن وثيقة الزي الرسمي الصادرة
        عن الصحة القابضة ({DOC.version} — {DOC.date})، وليست وثيقة رسمية. قبل
        الشراء، تأكد من المواصفة المطبّقة في منشأتك، فقد تصدر تحديثات أو
        استثناءات خاصة بكل تجمع.
      </p>
    </div>
  );
}
