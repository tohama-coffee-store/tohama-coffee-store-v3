/**
 * بيانات الهيكلة والتصنيفات الرسمية لواجهة متجر بن تهامة – TOHAMA COFFEE
 * ملاحظة: تحتوي هذه الملفات على تعريفات الأقسام والتصنيفات والهوية فقط،
 * بدون أي منتجات أو أسعار أو بيانات وهمية.
 */

export const BLEND_TYPES = [
  { id: 'light', label: 'فاتح', summary: 'تحميص أشقر خفيف يبرز النكهة العطرية والنعومة.' },
  { id: 'medium', label: 'وسط', summary: 'توازن مثالي بين القوام والرائحة الكلاسيكية.' },
  { id: 'dark', label: 'غامق', summary: 'تحميص داكن غني بمرارة معتدلة وقوام ممتلئ.' },
  { id: 'special', label: 'مخصوص', summary: 'خلطة بن تهامة التراثية المعتقة منذ عام 1999.' },
  { id: 'exception', label: 'اكسبشن', summary: 'توليفة مختارة لعشاق القوة والتركيز العالي.' },
  { id: 'global', label: 'جلوبال', summary: 'مزيج حبوب منتقاة من أشهر مزارع البن العالمية.' },
  { id: 'espresso', label: 'إسبريسو', summary: 'تحميص مخصص لاستخلاص الكريما الغنية والمتوازنة.' },
];

export const PURE_ORIGINS = [
  { id: 'brazil', label: 'بن برازيلي', region: 'أمريكا الجنوبية', note: 'حلاوة شوكولاتية وقوام ناعم متوازن.' },
  { id: 'ethiopia', label: 'بن إثيوبي', region: 'شرق أفريقيا', note: 'نكهات زهرية وفاكهية عطرية صافية.' },
  { id: 'colombia', label: 'بن كولومبي', region: 'جبال الأنديز', note: 'حموضة مشرقة مع لمسة كراميل ناعمة.' },
  { id: 'india', label: 'بن هندي', region: 'جنوب آسيا', note: 'قوام ثقيل وتوابل دافئة مثالية للقهوة الشرقية.' },
];

export const FRENCH_PROFILES = [
  { id: 'french-classic', label: 'قهوة فرنسية كلاسيك', note: 'نعومة كريمية ممزوجة بالبن المحمص بعناية.' },
  { id: 'french-flavored', label: 'قهوة فرنسية بنكهات دافئة', note: 'توازن مخملي معد للتحضير السريع والمذاق الغني.' },
  { id: 'instant-range', label: 'المنتجات سريعة الذوبان', note: 'تحضير فوري بجودة بن تهامة المعتمدة في أي وقت.' },
];

export const BEVERAGE_TYPES = [
  { id: 'hot-drinks', label: 'مشروبات ساخنة', note: 'تشكيلة مشروبات الكافيه الدافئة المحضرة بمكونات مختارة.' },
  { id: 'cold-brews', label: 'مشروبات مثلجة', note: 'خلطات القهوة الباردة والمنعشة سريعة التقديم.' },
  { id: 'seasonal-mixes', label: 'خلطات الضيافة', note: 'مشروبات عربية وشرقية أصيلة للمجالس والضيافة.' },
];

export const COPPER_TOOLS_TYPES = [
  { id: 'kanaka-copper', label: 'كنك نحاس مطروق يدويًا', note: 'توزيع حراري مثالي لوجه قهوة غني ومتماسك.' },
  { id: 'dallah-sets', label: 'دلال وأطقم ضيافة نحاسية', note: 'حرفية تقليدية ولمعان دافئ يليق بالمجالس.' },
  { id: 'copper-burners', label: 'سبرتايات ومواقد نحاسية', note: 'تحضير بطيء على نار هادئة لاستخلاص النكهة الكاملة.' },
];

export const SPECIALTY_GEAR_TYPES = [
  { id: 'v60-drippers', label: 'أدوات التقطير V60', note: 'ترشيح نقي يبرز تفاصيل القهوة المختصة.' },
  { id: 'grinders-scales', label: 'مطاحن وموازين دقيقة', note: 'درجة طحن متجانسة ومعايرة احترافية لكل كوب.' },
  { id: 'kettles-servers', label: 'أباريق التقديم والغلايات', note: 'تحكم دقيق في الصب ودرجة الحرارة.' },
];

export const OFFER_CHANNELS = [
  {
    id: 'seasonal-offers',
    badge: 'قسم العروض',
    title: 'عروض التوليفات المختارة',
    description: 'تخفيضات موسمية وباقات توفيرية يتم تفعيلها وإدارتها مباشرة عند ربط الكتالوج.',
  },
  {
    id: 'bundle-offers',
    badge: 'باقات التوفير',
    title: 'باقات القهوة والأدوات النحاسية',
    description: 'تجهيزات متكاملة تجمع بين البن الطازج وأدوات التحضير التقليدية والمختصة.',
  },
  {
    id: 'first-order',
    badge: 'ترحيب بالعملاء',
    title: 'عروض حصرية لعملاء المتجر الإلكتروني',
    description: 'قسم مخصص لمتابعة أحدث الخصومات المعتمدة فور إطلاق الكتالوج.',
  },
];

export const STORE_FEATURES = [
  {
    id: 'heritage-1999',
    title: 'خبرة تمتد منذ 1999',
    description: 'أكثر من ربع قرن في انتقاء وتحميص أجود حبوب البن وفق معايير بن تهامة الأصيلة.',
  },
  {
    id: 'fresh-roast',
    title: 'تحميص طازج ومعايير دقيقة',
    description: 'تحميص مدروس وتعبئة محكمة تحافظ على الزيوت العطرية والنكهة الطازجة.',
  },
  {
    id: 'fast-shipping',
    title: 'تغليف آمن وتوصيل سريع',
    description: 'تجهيز منظم للطلبات ومتابعة مستمرة لحالة الشحنة حتى باب منزلك.',
  },
  {
    id: 'flexible-payment',
    title: 'طرق دفع مرنة وموثوقة',
    description: 'خيارات دفع متنوعة تشمل الدفع عند الاستلام، InstaPay، ونظام العربون المعتمد.',
  },
];

export const FOOTER_COLUMNS = [
  {
    id: 'departments',
    title: 'أقسام المتجر',
    links: [
      { label: 'جميع المنتجات', href: '/products' },
      { label: 'التوليفات', href: '/category/blends' },
      { label: 'البن الصافي', href: '/category/single-origin' },
      { label: 'القهوة الفرنسية', href: '/category/french-coffee' },
      { label: 'المنتجات سريعة الذوبان', href: '/category/instant' },
      { label: 'المشروبات', href: '/category/beverages' },
      { label: 'الأدوات النحاسية', href: '/category/copper-tools' },
      { label: 'أدوات القهوة المختصة', href: '/category/specialty-gear' },
    ],
  },
  {
    id: 'customer-care',
    title: 'تسوق وخدمة العملاء',
    links: [
      { label: 'العروض والخصومات', href: '/products?offers=1' },
      { label: 'العروض والباقات المختارة', href: '/#offers' },
      { label: 'مميزات المتجر', href: '/#features' },
      { label: 'سلة المشتريات', href: '/cart' },
      { label: 'حساب العميل', upcoming: true },
      { label: 'قائمة المفضلة', upcoming: true },
    ],
  },
  {
    id: 'about-tohama',
    title: 'عن بن تهامة',
    links: [
      { label: 'قصتنا منذ 1999', href: '/#hero' },
      { label: 'دليل أقسام المتجر', href: '/#categories' },
      { label: 'نظام التصميم والهوية', href: '/design-system' },
    ],
  },
];
