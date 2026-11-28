import { FirestoreBook, Language } from '../types';

export type StageId = 'primary' | 'prep' | 'secondary';

export interface MadrasetnaBook {
  id: string;
  subjectAr: string;
  subjectEn: string;
  bookTitleAr: string;
  bookTitleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  accent: string;
  moeUrl: string;
}

export interface GradeDefinition {
  id: string;
  stage: StageId;
  labelAr: string;
  labelEn: string;
  stageAr: string;
  stageEn: string;
  portalUrl: string;
  books: MadrasetnaBook[];
}

const MOE_PORTAL = 'https://elearnningcontent.moe.gov.eg/';

function mkBook(
  gradeId: string,
  slug: string,
  subjectAr: string,
  subjectEn: string,
  bookTitleAr: string,
  bookTitleEn: string,
  descriptionAr: string,
  descriptionEn: string,
  accent: string
): MadrasetnaBook {
  return {
    id: `${gradeId}_${slug}`,
    subjectAr,
    subjectEn,
    bookTitleAr,
    bookTitleEn,
    descriptionAr,
    descriptionEn,
    accent,
    moeUrl: MOE_PORTAL,
  };
}

function primaryLowerBooks(gradeId: string, gradeAr: string, gradeEn: string): MadrasetnaBook[] {
  return [
    mkBook(
      gradeId,
      'arabic',
      'اللغة العربية',
      'Arabic Language',
      `كتاب اللغة العربية – ${gradeAr}`,
      `Arabic Language – ${gradeEn}`,
      'القراءة والكتابة والتعبير والأساليب والتراكيب اللغوية.',
      'Reading, writing, expression, and Arabic grammar foundations.',
      '#49C5FF'
    ),
    mkBook(
      gradeId,
      'math',
      'الرياضيات',
      'Mathematics',
      `كتاب الرياضيات – ${gradeAr}`,
      `Mathematics – ${gradeEn}`,
      'الأعداد والعمليات الحسابية والهندسة والقياس.',
      'Numbers, arithmetic operations, geometry, and measurement.',
      '#B7F36B'
    ),
    mkBook(
      gradeId,
      'english',
      'اللغة الإنجليزية (Connect)',
      'English (Connect)',
      `كتاب Connect – ${gradeAr}`,
      `Connect English – ${gradeEn}`,
      'المفردات الأساسية والمحادثة والصوتيات والقراءة.',
      'Core vocabulary, phonics, conversation, and reading skills.',
      '#9B83FF'
    ),
    mkBook(
      gradeId,
      'discover',
      'اكتشف (متعدد التخصصات)',
      'Discover (Multidisciplinary)',
      `كتاب اكتشف – ${gradeAr}`,
      `Discover – ${gradeEn}`,
      'العلوم والبيئة والمجتمع والتفكير العلمي المتكامل.',
      'Integrated science, environment, community, and inquiry skills.',
      '#74E5ED'
    ),
    mkBook(
      gradeId,
      'religion',
      'التربية الدينية',
      'Religious Education',
      `كتاب التربية الدينية – ${gradeAr}`,
      `Religious Education – ${gradeEn}`,
      'القيم والأخلاق والسير والعبادات الميسرة.',
      'Values, ethics, stories, and foundational religious studies.',
      '#FF648E'
    ),
    mkBook(
      gradeId,
      'values',
      'القيم واحترام الآخر',
      'Values & Respect',
      `كتاب القيم واحترام الآخر – ${gradeAr}`,
      `Values & Respect – ${gradeEn}`,
      'تنمية المهارات السلوكية والعمل الجماعي والتسامح.',
      'Character building, empathy, teamwork, and civic respect.',
      '#F59E0B'
    ),
  ];
}

function primaryUpperBooks(gradeId: string, gradeAr: string, gradeEn: string): MadrasetnaBook[] {
  return [
    mkBook(
      gradeId,
      'arabic',
      'اللغة العربية',
      'Arabic Language',
      `كتاب اللغة العربية – ${gradeAr}`,
      `Arabic Language – ${gradeEn}`,
      'النصوص والقواعد النحوية والإملاء والتعبير الكتابي.',
      'Literary texts, Arabic grammar, spelling, and composition.',
      '#49C5FF'
    ),
    mkBook(
      gradeId,
      'english',
      'اللغة الإنجليزية (Connect)',
      'English (Connect)',
      `كتاب Connect – ${gradeAr}`,
      `Connect English – ${gradeEn}`,
      'القواعد والمفردات والكتابة ومهارات الاستماع.',
      'Grammar, vocabulary, writing, and comprehension skills.',
      '#9B83FF'
    ),
    mkBook(
      gradeId,
      'math',
      'الرياضيات',
      'Mathematics',
      `كتاب الرياضيات – ${gradeAr}`,
      `Mathematics – ${gradeEn}`,
      'الكسور والأعداد العشرية والنسبة والهندسة والمساحات.',
      'Fractions, decimals, ratios, geometry, and area measurement.',
      '#B7F36B'
    ),
    mkBook(
      gradeId,
      'science',
      'العلوم',
      'Science',
      `كتاب العلوم – ${gradeAr}`,
      `Science – ${gradeEn}`,
      'الطاقة والمادة والكائنات الحية والتجارب الاستكشافية.',
      'Energy, matter, living systems, and scientific experiments.',
      '#74E5ED'
    ),
    mkBook(
      gradeId,
      'social',
      'الدراسات الاجتماعية',
      'Social Studies',
      `كتاب الدراسات الاجتماعية – ${gradeAr}`,
      `Social Studies – ${gradeEn}`,
      'جغرافية مصر والعالم العربي والتاريخ الحضاري.',
      'Geography of Egypt & the Arab world and historical heritage.',
      '#F59E0B'
    ),
    mkBook(
      gradeId,
      'ict',
      'تكنولوجيا المعلومات والاتصالات',
      'ICT & Digital Skills',
      `تكنولوجيا المعلومات والاتصالات – ${gradeAr}`,
      `ICT – ${gradeEn}`,
      'الأمن الرقمي، البحث الذكي، وأدوات الإنتاج التقنية.',
      'Digital safety, smart research, and productivity computing.',
      '#38BDF8'
    ),
    mkBook(
      gradeId,
      'skills',
      'المهارات المهنية',
      'Professional Skills',
      `المهارات المهنية – ${gradeAr}`,
      `Professional Skills – ${gradeEn}`,
      'التغذية الصحية، التخطيط المنزلي، والمشروعات العملية.',
      'Healthy living, resource planning, and hands-on projects.',
      '#34D399'
    ),
    mkBook(
      gradeId,
      'religion',
      'التربية الدينية',
      'Religious Education',
      `التربية الدينية – ${gradeAr}`,
      `Religious Education – ${gradeEn}`,
      'النصوص والأخلاق والقيم الروحية.',
      'Scripture, ethics, and spiritual values.',
      '#FF648E'
    ),
    mkBook(
      gradeId,
      'values',
      'القيم واحترام الآخر',
      'Values & Respect',
      `القيم واحترام الآخر – ${gradeAr}`,
      `Values & Respect – ${gradeEn}`,
      'المهارات الحياتية والرحمة والتعاون واحترام التنوع.',
      'Life skills, empathy, cooperation, and respect for diversity.',
      '#A78BFA'
    ),
  ];
}

function prepBooks(gradeId: string, gradeAr: string, gradeEn: string): MadrasetnaBook[] {
  return [
    mkBook(
      gradeId,
      'arabic',
      'اللغة العربية',
      'Arabic Language',
      `اللغة العربية – ${gradeAr}`,
      `Arabic Language – ${gradeEn}`,
      'النحو والصرف والبلاغة والنصوص الأدبية والقراءة.',
      'Arabic syntax, morphology, rhetoric, literature, and reading.',
      '#49C5FF'
    ),
    mkBook(
      gradeId,
      'english',
      'اللغة الإنجليزية',
      'English Language',
      `اللغة الإنجليزية – ${gradeAr}`,
      `English – ${gradeEn}`,
      'القواعد المتقدمة والمقالات والقصة المقررة والمحادثة.',
      'Intermediate grammar, essay writing, reader stories, and fluency.',
      '#9B83FF'
    ),
    mkBook(
      gradeId,
      'math',
      'الرياضيات (الجبر والهندسة)',
      'Mathematics (Algebra & Geometry)',
      `الرياضيات – ${gradeAr}`,
      `Mathematics – ${gradeEn}`,
      'الجبر والمعادلات والإحصاء والهندسة التحليلية والبرهان.',
      'Algebra, equations, statistics, geometric proofs, and coordinate math.',
      '#B7F36B'
    ),
    mkBook(
      gradeId,
      'science',
      'العلوم',
      'Science',
      `العلوم – ${gradeAr}`,
      `Science – ${gradeEn}`,
      'أساسيات الكيمياء والفيزياء والأحياء والتفاعلات والضوء والحركة.',
      'Foundational chemistry, physics, biology, reactions, light, and motion.',
      '#74E5ED'
    ),
    mkBook(
      gradeId,
      'social',
      'الدراسات الاجتماعية',
      'Social Studies',
      `الدراسات الاجتماعية – ${gradeAr}`,
      `Social Studies – ${gradeEn}`,
      'الجغرافيا الطبيعية والبشرية والتاريخ الحديث والمعاصر.',
      'Physical & human geography and modern history.',
      '#F59E0B'
    ),
    mkBook(
      gradeId,
      'ict',
      'الحاسب الآلي وتكنولوجيا المعلومات',
      'Computer & ICT',
      `الكمبيوتر وتكنولوجيا المعلومات – ${gradeAr}`,
      `Computer & ICT – ${gradeEn}`,
      'الخوارزميات، أساسيات البرمجة، وتطوير الويب التعليمي.',
      'Algorithms, programming basics, and digital creation.',
      '#38BDF8'
    ),
    mkBook(
      gradeId,
      'religion',
      'التربية الدينية',
      'Religious Education',
      `التربية الدينية – ${gradeAr}`,
      `Religious Education – ${gradeEn}`,
      'التفسير والحديث والسيرة والقيم المجتمعية.',
      'Religious studies, ethics, and community responsibility.',
      '#FF648E'
    ),
  ];
}

function secondaryFirstBooks(): MadrasetnaBook[] {
  const g = 'sec_1';
  return [
    mkBook(g, 'arabic', 'اللغة العربية', 'Arabic Language', 'اللغة العربية – الأول الثانوي', 'Arabic – Grade 10', 'النحو والبلاغة والأدب الجاهلي والإسلامي والنصوص.', 'Grammar, rhetoric, classical literature, and comprehension.', '#49C5FF'),
    mkBook(g, 'english', 'اللغة الإنجليزية', 'English', 'اللغة الإنجليزية – الأول الثانوي', 'English – Grade 10', 'تنمية مهارات القراءة الناقدة والترجمة والمقال.', 'Critical reading, translation, and academic writing.', '#9B83FF'),
    mkBook(g, 'lang2', 'اللغة الأجنبية الثانية', 'Second Foreign Language', 'الفرنسية / الألمانية / الإيطالية / الإسبانية – الأول الثانوي', 'French / German / Italian / Spanish – Grade 10', 'قواعد المحادثة والتعبير اليومي باللغة الثانية.', 'Everyday conversation and grammar in the second foreign language.', '#A78BFA'),
    mkBook(g, 'math', 'الرياضيات', 'Mathematics', 'الرياضيات – الأول الثانوي', 'Mathematics – Grade 10', 'الأعداد المركبة، حساب المثلثات، وتشابه المثلثات.', 'Complex numbers, trigonometry, and triangle similarity.', '#B7F36B'),
    mkBook(g, 'integrated_science', 'العلوم المتكاملة', 'Integrated Sciences', 'العلوم المتكاملة – الأول الثانوي', 'Integrated Sciences – Grade 10', 'الربط بين الفيزياء والكيمياء والأحياء والبيئة.', 'Unified concepts bridging physics, chemistry, biology, and ecology.', '#74E5ED'),
    mkBook(g, 'history', 'التاريخ', 'History', 'التاريخ – الأول الثانوي', 'History – Grade 10', 'الحضارة المصرية القديمة وحضارات العالم القديم.', 'Ancient Egyptian civilization and classical world history.', '#F59E0B'),
    mkBook(g, 'philosophy', 'الفلسفة والمنطق', 'Philosophy & Logic', 'الفلسفة والمنطق – الأول الثانوي', 'Philosophy & Logic – Grade 10', 'مهارات التفكير العلمي والنقدي والمنطق الصوري.', 'Scientific thinking, critical reasoning, and formal logic.', '#EC4899'),
    mkBook(g, 'ict', 'البرمجة والذكاء الاصطناعي', 'Programming & AI', 'البرمجة وتكنولوجيا المعلومات – الأول الثانوي', 'Programming & IT – Grade 10', 'مبادئ البرمجة والبيانات والتفكير الحسابي.', 'Programming fundamentals, data literacy, and computational thinking.', '#38BDF8'),
  ];
}

function secondarySecondBooks(): MadrasetnaBook[] {
  const g = 'sec_2';
  return [
    mkBook(g, 'arabic', 'اللغة العربية', 'Arabic Language', 'اللغة العربية – الثاني الثانوي', 'Arabic – Grade 11', 'الأدب العباسي والأندلسي والنحو والبلاغة المتقدمة.', 'Literature, advanced grammar, and classical rhetoric.', '#49C5FF'),
    mkBook(g, 'english', 'اللغة الإنجليزية', 'English', 'اللغة الإنجليزية – الثاني الثانوي', 'English – Grade 11', 'القواعد المتقدمة والترجمة والكتابة الأكاديمية.', 'Advanced grammar, translation, and essay structure.', '#9B83FF'),
    mkBook(g, 'lang2', 'اللغة الأجنبية الثانية', 'Second Foreign Language', 'اللغة الأجنبية الثانية – الثاني الثانوي', 'Second Language – Grade 11', 'المواقف اللغوية وكتابة الرسائل والموضوعات.', 'Situational communication and structured writing.', '#A78BFA'),
    mkBook(g, 'math_pure', 'الرياضيات البحتة', 'Pure Mathematics', 'الجبر والتفاضل وحساب المثلثات – الثاني الثانوي', 'Algebra, Calculus & Trig – Grade 11', 'الدوال والنهايات والاشتقاق والمتتابعات.', 'Functions, limits, derivatives, and sequences.', '#B7F36B'),
    mkBook(g, 'math_applied', 'الرياضيات التطبيقية (الميكانيكا)', 'Applied Mathematics', 'الاستاتيكا والهندسة الفراغية – الثاني الثانوي', 'Statics & Solid Geometry – Grade 11', 'محصلة القوى، الاتزان، والمستقيمات والمستويات.', 'Force resultants, equilibrium, and 3D geometry.', '#34D399'),
    mkBook(g, 'physics', 'الفيزياء', 'Physics', 'الفيزياء – الثاني الثانوي', 'Physics – Grade 11', 'الموجات، الضوء، الموائع، وقوانين الغازات.', 'Waves, optics, fluid mechanics, and gas laws.', '#74E5ED'),
    mkBook(g, 'chemistry', 'الكيمياء', 'Chemistry', 'الكيمياء – الثاني الثانوي', 'Chemistry – Grade 11', 'بنية الذرة، الجدول الدوري، والروابط الكيميائية.', 'Atomic structure, periodic trends, and chemical bonding.', '#38BDF8'),
    mkBook(g, 'biology', 'الأحياء', 'Biology', 'الأحياء – الثاني الثانوي', 'Biology – Grade 11', 'التغذية والنقل والتنفس والإحساس في الكائنات الحية.', 'Nutrition, transport, respiration, and coordination.', '#10B981'),
    mkBook(g, 'history', 'التاريخ', 'History', 'التاريخ الإسلامي – الثاني الثانوي', 'History – Grade 11', 'مصر والدولة الإسلامية والحضارة العربية.', 'Islamic civilization, Egypt through the ages, and cultural heritage.', '#F59E0B'),
    mkBook(g, 'geography', 'الجغرافيا', 'Geography', 'جغرافية التنمية – الثاني الثانوي', 'Development Geography – Grade 11', 'الموارد الاقتصادية والبيئية والتنمية المستدامة.', 'Economic resources, environment, and sustainable development.', '#FB923C'),
    mkBook(g, 'psychology', 'علم النفس والاجتماع', 'Psychology & Sociology', 'علم النفس والاجتماع – الثاني الثانوي', 'Psychology & Sociology – Grade 11', 'الدوافع والانفعالات والعمليات المعرفية والمجتمع.', 'Motivation, cognition, social institutions, and behavior.', '#FF648E'),
  ];
}

function secondaryThirdBooks(): MadrasetnaBook[] {
  const g = 'sec_3';
  return [
    mkBook(g, 'arabic', 'اللغة العربية', 'Arabic Language', 'اللغة العربية – الثالث الثانوي', 'Arabic – Grade 12', 'النحو الشامل، البلاغة، المدارس الشعرية، والقراءة المتحررة.', 'Comprehensive grammar, rhetoric, modern literary schools, and reading.', '#49C5FF'),
    mkBook(g, 'english', 'اللغة الإنجليزية', 'English', 'اللغة الإنجليزية – الثالث الثانوي', 'English – Grade 12', 'التراكيب المتقدمة، القطع الاستيعابية، والترجمة والمقال.', 'Advanced structures, comprehension passages, translation, and essays.', '#9B83FF'),
    mkBook(g, 'lang2', 'اللغة الأجنبية الثانية', 'Second Foreign Language', 'اللغة الأجنبية الثانية – الثالث الثانوي', 'Second Language – Grade 12', 'مراجعة شاملة لقواعد ومفردات اللغة الثانية.', 'Full mastery of second language grammar and writing.', '#A78BFA'),
    mkBook(g, 'physics', 'الفيزياء', 'Physics', 'الفيزياء – الثالث الثانوي', 'Physics – Grade 12', 'الكهربية التيارية، المغناطيسية، الحث، والفيزياء الحديثة.', 'Electric circuits, electromagnetism, induction, and modern physics.', '#74E5ED'),
    mkBook(g, 'chemistry', 'الكيمياء', 'Chemistry', 'الكيمياء – الثالث الثانوي', 'Chemistry – Grade 12', 'العناصر الانتقالية، التحليل، الاتزان، والعضوية.', 'Transition elements, analytical chemistry, equilibrium, and organic chemistry.', '#38BDF8'),
    mkBook(g, 'biology', 'الأحياء', 'Biology', 'الأحياء – الثالث الثانوي', 'Biology – Grade 12', 'الدعامة والحركة، الهرمونات، التكاثر، والمناعة، وDNA.', 'Support & movement, hormones, reproduction, immunity, and DNA.', '#10B981'),
    mkBook(g, 'math_pure', 'الرياضيات البحتة', 'Pure Mathematics', 'التفاضل والتكامل والجبر والهندسة – الثالث الثانوي', 'Calculus, Algebra & Solid Geometry – Grade 12', 'التكامل، المعادلات التفاضلية، المحددات، والهندسة الفراغية.', 'Integration, calculus applications, matrices, and 3D vectors.', '#B7F36B'),
    mkBook(g, 'math_applied', 'الرياضيات التطبيقية', 'Applied Mathematics', 'الاستاتيكا والديناميكا – الثالث الثانوي', 'Statics & Dynamics – Grade 12', 'الاحتكاك، العزوم، قوانين نيوتن، الشغل والطاقة.', 'Friction, moments, Newton laws, work, and energy.', '#34D399'),
    mkBook(g, 'statistics', 'الإحصاء', 'Statistics', 'الإحصاء – الثالث الثانوي', 'Statistics – Grade 12', 'الارتباط والانحدار والاحتمال والتوزيع الطبيعي.', 'Correlation, regression, probability, and normal distribution.', '#2DD4BF'),
    mkBook(g, 'history', 'التاريخ', 'History', 'تاريخ مصر والعرب الحديث – الثالث الثانوي', 'Modern History – Grade 12', 'الحملة الفرنسية، محمد علي، الثورات المصرية، والقضايا العربية.', 'Modern history of Egypt, revolutions, and Arab modern history.', '#F59E0B'),
    mkBook(g, 'geography', 'الجغرافيا السياسية', 'Political Geography', 'الجغرافيا السياسية – الثالث الثانوي', 'Political Geography – Grade 12', 'الدولة ومقوماتها والحدود والتكتلات الاقتصادية.', 'States, borders, geopolitics, and international blocs.', '#FB923C'),
    mkBook(g, 'psychology', 'علم النفس والاجتماع', 'Psychology & Sociology', 'علم النفس والاجتماع – الثالث الثانوي', 'Psychology & Sociology – Grade 12', 'الذكاء والتعلم والنمو والنظريات الاجتماعية.', 'Intelligence, learning theories, growth, and sociological concepts.', '#FF648E'),
  ];
}

export const MADRASETNA_GRADES: GradeDefinition[] = [
  {
    id: 'primary_1',
    stage: 'primary',
    labelAr: 'الصف الأول الابتدائي',
    labelEn: 'Primary 1 (Grade 1)',
    stageAr: 'المرحلة الابتدائية',
    stageEn: 'Primary Stage',
    portalUrl: MOE_PORTAL,
    books: primaryLowerBooks('primary_1', 'الأول الابتدائي', 'Primary 1'),
  },
  {
    id: 'primary_2',
    stage: 'primary',
    labelAr: 'الصف الثاني الابتدائي',
    labelEn: 'Primary 2 (Grade 2)',
    stageAr: 'المرحلة الابتدائية',
    stageEn: 'Primary Stage',
    portalUrl: MOE_PORTAL,
    books: primaryLowerBooks('primary_2', 'الثاني الابتدائي', 'Primary 2'),
  },
  {
    id: 'primary_3',
    stage: 'primary',
    labelAr: 'الصف الثالث الابتدائي',
    labelEn: 'Primary 3 (Grade 3)',
    stageAr: 'المرحلة الابتدائية',
    stageEn: 'Primary Stage',
    portalUrl: MOE_PORTAL,
    books: primaryLowerBooks('primary_3', 'الثالث الابتدائي', 'Primary 3'),
  },
  {
    id: 'primary_4',
    stage: 'primary',
    labelAr: 'الصف الرابع الابتدائي',
    labelEn: 'Primary 4 (Grade 4)',
    stageAr: 'المرحلة الابتدائية',
    stageEn: 'Primary Stage',
    portalUrl: MOE_PORTAL,
    books: primaryUpperBooks('primary_4', 'الرابع الابتدائي', 'Primary 4'),
  },
  {
    id: 'primary_5',
    stage: 'primary',
    labelAr: 'الصف الخامس الابتدائي',
    labelEn: 'Primary 5 (Grade 5)',
    stageAr: 'المرحلة الابتدائية',
    stageEn: 'Primary Stage',
    portalUrl: MOE_PORTAL,
    books: primaryUpperBooks('primary_5', 'الخامس الابتدائي', 'Primary 5'),
  },
  {
    id: 'primary_6',
    stage: 'primary',
    labelAr: 'الصف السادس الابتدائي',
    labelEn: 'Primary 6 (Grade 6)',
    stageAr: 'المرحلة الابتدائية',
    stageEn: 'Primary Stage',
    portalUrl: MOE_PORTAL,
    books: primaryUpperBooks('primary_6', 'السادس الابتدائي', 'Primary 6'),
  },
  {
    id: 'prep_1',
    stage: 'prep',
    labelAr: 'الصف الأول الإعدادي',
    labelEn: 'Preparatory 1 (Grade 7)',
    stageAr: 'المرحلة الإعدادية',
    stageEn: 'Preparatory Stage',
    portalUrl: MOE_PORTAL,
    books: prepBooks('prep_1', 'الأول الإعدادي', 'Prep 1'),
  },
  {
    id: 'prep_2',
    stage: 'prep',
    labelAr: 'الصف الثاني الإعدادي',
    labelEn: 'Preparatory 2 (Grade 8)',
    stageAr: 'المرحلة الإعدادية',
    stageEn: 'Preparatory Stage',
    portalUrl: MOE_PORTAL,
    books: prepBooks('prep_2', 'الثاني الإعدادي', 'Prep 2'),
  },
  {
    id: 'prep_3',
    stage: 'prep',
    labelAr: 'الصف الثالث الإعدادي',
    labelEn: 'Preparatory 3 (Grade 9)',
    stageAr: 'المرحلة الإعدادية',
    stageEn: 'Preparatory Stage',
    portalUrl: MOE_PORTAL,
    books: prepBooks('prep_3', 'الثالث الإعدادي', 'Prep 3'),
  },
  {
    id: 'sec_1',
    stage: 'secondary',
    labelAr: 'الصف الأول الثانوي',
    labelEn: 'Secondary 1 (Grade 10)',
    stageAr: 'المرحلة الثانوية',
    stageEn: 'Secondary Stage',
    portalUrl: MOE_PORTAL,
    books: secondaryFirstBooks(),
  },
  {
    id: 'sec_2',
    stage: 'secondary',
    labelAr: 'الصف الثاني الثانوي',
    labelEn: 'Secondary 2 (Grade 11)',
    stageAr: 'المرحلة الثانوية',
    stageEn: 'Secondary Stage',
    portalUrl: MOE_PORTAL,
    books: secondarySecondBooks(),
  },
  {
    id: 'sec_3',
    stage: 'secondary',
    labelAr: 'الصف الثالث الثانوي (الثانوية العامة)',
    labelEn: 'Secondary 3 (Grade 12)',
    stageAr: 'المرحلة الثانوية',
    stageEn: 'Secondary Stage',
    portalUrl: MOE_PORTAL,
    books: secondaryThirdBooks(),
  },
];

export function findGradeDefinition(gradeValue: string | undefined | null): GradeDefinition | undefined {
  if (!gradeValue) return undefined;
  const normalized = gradeValue.trim().toLowerCase();
  return MADRASETNA_GRADES.find(
    (g) =>
      g.id === normalized ||
      g.labelAr.toLowerCase() === normalized ||
      g.labelEn.toLowerCase() === normalized
  );
}

export function formatGradeLabel(gradeValue: string | undefined | null, language: Language): string {
  if (!gradeValue) return language === 'ar' ? 'لم يحدد الصف بعد' : 'Grade not set';
  const found = findGradeDefinition(gradeValue);
  if (found) return language === 'ar' ? found.labelAr : found.labelEn;
  return gradeValue;
}

export function getAllFirestoreBooks(): FirestoreBook[] {
  const out: FirestoreBook[] = [];
  for (const grade of MADRASETNA_GRADES) {
    for (const b of grade.books) {
      out.push({
        bookId: b.id,
        gradeId: grade.id,
        stage: grade.stage,
        gradeLabelAr: grade.labelAr,
        gradeLabelEn: grade.labelEn,
        subjectAr: b.subjectAr,
        subjectEn: b.subjectEn,
        bookTitleAr: b.bookTitleAr,
        bookTitleEn: b.bookTitleEn,
        descriptionAr: b.descriptionAr,
        descriptionEn: b.descriptionEn,
        accent: b.accent,
        moeUrl: b.moeUrl,
        term: 'both',
        isCatalogBook: true,
      });
    }
  }
  return out;
}

export function getLocalBooksForGrade(gradeId?: string | null): FirestoreBook[] {
  const all = getAllFirestoreBooks();
  if (!gradeId || gradeId === 'all') return all;
  return all.filter((b) => b.gradeId === gradeId);
}

