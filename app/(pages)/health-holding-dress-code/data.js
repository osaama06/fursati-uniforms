// بيانات الزي الموحد المعتمد في الصحة القابضة
// المصدر: وثيقة "الزي الرسمي — Medical Dress Code"، نسخة 1، 12 مارس 2026
// ⚠️ كل لون وكود Pantone ومسمى وظيفي هنا منقول من الوثيقة الرسمية كما هو.
//    لا تُعدّل أي قيمة إلا بمراجعة نسخة محدّثة من الوثيقة.

export const DOC = {
  title: "الزي الرسمي — Medical Dress Code",
  version: "نسخة 1",
  date: "12 مارس 2026",
  issuer: "الصحة القابضة (Health Holding)",
};

// الألوان التقريبية للعرض فقط — المرجع المعتمد هو كود Pantone
export const UNIFORMS = [
  {
    id: "sky-blue",
    name: "أزرق سماوي",
    nameEn: "Sky Blue",
    pantone: "Pantone 2905 C",
    swatch: "#5B9BD5",
    type: "طقم سكراب",
    top: {
      male:
        "رقبة V، جيب صدر أيسر، جيبان جانبيان، وفتحة جانبية صغيرة، مع شعار التجمع.",
      female:
        "أكمام طويلة قابلة للطي، رقبة دائرية، جيب صدر أيسر، جيبان سفليان، مع شعار التجمع.",
    },
    trousers: {
      male: "خصر مطاطي برباط، جيبان جانبيان، وجيب سفلي في الساق اليمنى.",
      female: "خصر مطاطي برباط، جيبان جانبيان، وجيب سفلي في الساق اليمنى.",
    },
    positions: [
      "طبيب — Physician",
      "استشاري — Consultant",
      "صيدلي — Pharmacist",
      "أخصائي تغذية إكلينيكية — Clinical Dietitian",
      "فني مختبر — Lab Technician",
      "فني سحب دم — Phlebotomist",
      "أخصائي مختبر التعليم الطبي — Medical Education Lab Specialist",
      "أخصائي رنين مغناطيسي — MRI Specialist",
      "أخصائي علاج طبيعي — Physical Therapist",
      "أخصائي أشعة — Radiology Specialist",
      "أخصائي تصوير إشعاعي — Radiography Specialist",
      "أخصائي موجات فوق صوتية — Ultrasound Specialist",
      "أخصائي علاج وظيفي — Occupational Therapist",
      "أخصائي مكافحة عدوى — Infection Control Specialist",
      "تقني تخطيط صدى القلب — Echocardiography Technologist",
      "أخصائي علاج إشعاعي — Radiation Therapist",
      "عالم مختبرات إكلينيكية — Clinical Lab Scientist",
      "أخصائي مساعدة أسنان — Dental Assisting Specialist",
      "أخصائي صحة أسنان — Dental Hygiene Specialist",
      "أخصائي مختبر أسنان — Dental Laboratory Specialist",
      "أخصائي تخاطب ولغة — Speech Language Pathologist",
      "فني جبائر — Cast Technician",
      "أخصائي علاج بالفن — ART Therapist",
      "فني ضخ قلبي وعائي — Cardiovascular Perfusion Technician",
      "أخصائي تخدير — Anesthesia Specialist",
      "مثقف صحي — Health Educator",
      "مثقف مرضى — Patient Educator",
      "أخصائي خدمة اجتماعية — Social Work Specialist",
      "أخصائي خدمات اجتماعية — Social Service Specialist",
      "أخصائي صحة عامة — Public Health Specialist",
      "فني تخدير — Anesthesia Tech",
      "فني تخطيط صدى القلب — Echocardiography Technician",
      "فني أشعة — Radiology Technician",
      "فني موجات فوق صوتية — Ultrasound Technician",
      "فني أسنان — Dental Technician",
      "تقني قسطرة قلبية — Cardiac Cath Technologist",
      "فني قسطرة قلبية — Cardiac Cath Technician",
      "فني فسيولوجيا عصبية — Neurophysiology Technician",
      "أخصائي تقنيات تأهيل — Specialist-Rehab Technique",
      "أخصائي ترفيه علاجي — Recreation Therapist",
      "فني مساعدة أسنان — Dental Assisting Technician",
      "أخصائي بحوث إكلينيكية — Clinical Research Specialist",
      "تقني محاكاة — Simulation Technologist",
      "تقني دراسات النوم — Sleep Technologist",
    ],
  },
  {
    id: "navy-blue",
    name: "أزرق كحلي",
    nameEn: "Navy Blue",
    pantone: "Pantone 2965 C",
    swatch: "#0D2B45",
    type: "طقم سكراب",
    top: {
      male:
        "أكمام قصيرة، رقبة V، جيب صدر أيسر، جيبان سفليان، وجيب قلم على الكتف الأيسر، مع شعار التجمع.",
      female:
        "أكمام طويلة قابلة للطي مع مثبّت، ياقة صينية بأزرار أمامية، جيب صدر أيسر، جيبان سفليان، مع شعار التجمع.",
    },
    trousers: {
      male: "خصر مطاطي برباط، جيبان جانبيان، وجيب سفلي في الساق اليمنى.",
      female: "خصر مطاطي برباط، جيبان جانبيان، وجيب سفلي في الساق اليمنى.",
    },
    positions: [
      "ممرض مسؤول — Charge Nurse",
      "رئيس تمريض — Head Nurse",
      "مدير تمريض — Nurse Manager",
      "مثقف تمريض — Nursing Educator",
      "مدرب تمريض إكلينيكي — Nursing Clinical Instructor",
      "أخصائي تدريب تمريض — Nursing Training Specialist",
      "مدير التمريض — Director of Nursing",
    ],
  },
  {
    id: "yale-blue",
    name: "أزرق ييل",
    nameEn: "Yale Blue",
    pantone: "Pantone 294 C",
    swatch: "#0B62C4",
    type: "طقم سكراب",
    top: {
      male:
        "أكمام قصيرة، رقبة V، جيب صدر أيسر، جيبان سفليان، وجيب قلم على الكتف الأيسر، مع شعار التجمع.",
      female:
        "أكمام طويلة قابلة للطي، ياقة صينية بأزرار أمامية، جيب صدر أيسر، جيبان سفليان، مع شعار التجمع.",
    },
    trousers: {
      male: "خصر مطاطي برباط، جيبان جانبيان، وجيب سفلي في الساق اليمنى.",
      female: "خصر مطاطي برباط، جيبان جانبيان، وجيب سفلي في الساق اليمنى.",
    },
    positions: [
      "ممرض ممارس — Staff Nurse",
      "ممرض مساعد — Assistant Nurse",
      "فني تمريض — Nurse Technician",
      "مساعد رعاية صحية (أول) — Health Care Assistant I",
      "مساعد رعاية مرضى — Patient Care Assistant",
      "تقني تمريض — Technician Nursing",
    ],
  },
  {
    id: "light-green",
    name: "أخضر فاتح",
    nameEn: "Light Green",
    pantone: "Pantone 5575 C",
    swatch: "#86A796",
    type: "طقم سكراب",
    top: {
      male:
        "أكمام قصيرة، رقبة V، جيب صدر أيسر، جيبان سفليان، وجيب قلم على الكتف الأيسر، مع شعار التجمع.",
      female:
        "أكمام طويلة قابلة للطي، رقبة دائرية، جيب صدر أيسر، جيبان سفليان، مع شعار التجمع.",
    },
    trousers: {
      male: "خصر مطاطي برباط، جيبان جانبيان، وجيب سفلي في الساق اليمنى.",
      female: "خصر مطاطي برباط، جيبان جانبيان، وجيب سفلي في الساق اليمنى.",
    },
    positions: [
      "أخصائي علاج تنفسي — Respiratory Therapist",
      "فني علاج تنفسي — Respiratory Technician",
      "مشرف تعقيم — Sterilization Supervisor",
      "أخصائي تعقيم مركزي — CSSD Specialist",
      "فني تعقيم مركزي — CSSD Technician",
    ],
  },
];

// البالطو الأبيض — بند منفصل في الوثيقة
export const LAB_COAT = {
  id: "white-lab-coat",
  name: "البالطو الأبيض",
  nameEn: "White Lab Coat",
  pantone: "Pantone White",
  swatch: "#FFFFFF",
  wornBy: "الأطباء والاستشاريون (Physicians and Consultants)",
  design: {
    male:
      "جيب صدر أيسر، جيبان جانبيان بفتحة، جيبان جانبيان، بطول الركبة، أكمام طويلة، بياقة، وفتحة خلفية وسطية سفلية، مع شعار التجمع.",
    female:
      "جيب صدر أيسر، جيبان جانبيان، بطول الركبة، أكمام طويلة، بياقة، مع شعار التجمع.",
  },
};

// شارة المسمى الوظيفي (Velcro) — إلزامية على الصدر الأيمن
export const BADGE_POSITIONS = [
  "صيدلي — Pharmacist",
  "أخصائي تغذية إكلينيكية — Clinical Dietitian",
  "فني مختبر — Lab Technician",
  "فني سحب دم — Phlebotomist",
  "أخصائي مختبر التعليم الطبي — Medical Education Lab Specialist",
  "أخصائي رنين مغناطيسي — MRI Specialist",
  "أخصائي علاج طبيعي — Physical Therapist",
  "أخصائي أشعة — Radiology Specialist",
  "أخصائي تصوير إشعاعي — Radiography Specialist",
  "أخصائي موجات فوق صوتية — Ultrasound Specialist",
  "أخصائي علاج وظيفي — Occupational Therapist",
  "أخصائي مكافحة عدوى — Infection Control Specialist",
  "تقني تخطيط صدى القلب — Echocardiography Technologist",
  "أخصائي علاج إشعاعي — Radiation Therapist",
  "عالم مختبرات إكلينيكية — Clinical Lab Scientist",
  "أخصائي مساعدة أسنان — Dental Assisting Specialist",
  "أخصائي صحة أسنان — Dental Hygiene Specialist",
  "أخصائي مختبر أسنان — Dental Laboratory Specialist",
  "أخصائي تخاطب ولغة — Speech Language Pathologist",
  "فني جبائر — Cast Technician",
  "أخصائي علاج بالفن — ART Therapist",
  "فني ضخ قلبي وعائي — Cardiovascular Perfusion Technician",
  "أخصائي تخدير — Anesthesia Specialist",
  "مثقف صحي — Health Educator",
  "مثقف مرضى — Patient Educator",
  "أخصائي خدمة اجتماعية — Social Work Specialist",
  "أخصائي خدمات اجتماعية — Social Service Specialist",
  "أخصائي صحة عامة — Public Health Specialist",
  "أخصائي تغذية — Dietitian Specialist",
  "مثقف تمريض — Nursing Educator",
  "مدرب تمريض إكلينيكي — Nursing Clinical Instructor",
  "أخصائي تدريب تمريض — Nursing Training Specialist",
  "مدير التمريض — Director of Nursing",
];

// جاكيت التمريض
export const WARMUP_JACKET = {
  name: "جاكيت التمريض",
  nameEn: "Nursing Warm-up Jacket",
  pantone: "Pantone 2965 C",
  swatch: "#0D2B45",
  design:
    "جاكيت تمريض كحلي للجنسين، رقبة دائرية، إغلاق أمامي بكبسولات، أكمام طويلة بأساور مضلّعة، قصّة كلاسيكية، جيب صدر أيسر وجيبان أماميان سفليان، مع شعار التجمع.",
};
