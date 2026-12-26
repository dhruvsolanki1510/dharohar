// ---- languages: English, हिन्दी, मराठी. Each entry: [en, hi, mr]
const LANGS = [['en', 'English'], ['hi', 'हिन्दी'], ['mr', 'मराठी']];
const T = {
  product: ['Product', 'प्रोडक्ट', 'प्रॉडक्ट'], plans: ['Plans', 'प्लान', 'प्लॅन'], about: ['About', 'हमारे बारे में', 'आमच्याबद्दल'], contact: ['Contact', 'संपर्क', 'संपर्क'], terms: ['Terms', 'शर्तें', 'अटी'],
  login: ['Log in', 'लॉग इन', 'लॉग इन'], signup: ['Sign up', 'साइन अप', 'साइन अप'], getStarted: ['Get started free', 'मुफ़्त शुरू करें', 'मोफत सुरू करा'], logout: ['Log out', 'लॉग आउट', 'लॉग आउट'],
  heroA: ['Every important paper and photo.', 'हर ज़रूरी काग़ज़ और फ़ोटो।', 'प्रत्येक महत्त्वाचा कागद आणि फोटो.'], heroB: ['One private vault.', 'एक निजी वॉल्ट।', 'एक खाजगी व्हॉल्ट.'],
  heroLead: ['Keep IDs, property papers, insurance and family photos in one place — then open a separate shared vault with your partner, your family or your siblings, and choose exactly who sees what.',
    'पहचान पत्र, संपत्ति के काग़ज़, बीमा और परिवार की फ़ोटो एक जगह रखें — फिर जीवनसाथी, परिवार या भाई-बहनों के साथ अलग साझा वॉल्ट बनाएँ और तय करें कि कौन क्या देखे।',
    'ओळखपत्रे, मालमत्तेची कागदपत्रे, विमा आणि कुटुंबाचे फोटो एकाच ठिकाणी ठेवा — मग जोडीदार, कुटुंब किंवा भावंडांसोबत वेगळा शेअर्ड व्हॉल्ट उघडा आणि कोण काय पाहील ते ठरवा.'],
  privateDefault: ['Private by default', 'डिफ़ॉल्ट रूप से निजी', 'डीफॉल्टने खाजगी'], forOrgs: ['For organisations', 'संस्थाओं के लिए', 'संस्थांसाठी'],
  welcomeBack: ['Welcome back', 'फिर से स्वागत है', 'पुन्हा स्वागत आहे'], createAcc: ['Create your vault', 'अपना वॉल्ट बनाएँ', 'तुमचा व्हॉल्ट तयार करा'],
  personal: ['Personal', 'व्यक्तिगत', 'वैयक्तिक'], organisation: ['Organisation', 'संस्था', 'संस्था'], name: ['Full name', 'पूरा नाम', 'पूर्ण नाव'], email: ['Email', 'ईमेल', 'ईमेल'], password: ['Password', 'पासवर्ड', 'पासवर्ड'],
  language: ['Language', 'भाषा', 'भाषा'], noAcc: ["Don't have an account?", 'खाता नहीं है?', 'खाते नाही?'], haveAcc: ['Already have an account?', 'पहले से खाता है?', 'आधीच खाते आहे?'],
  home: ['Home', 'होम', 'होम'], vaults: ['Vaults', 'वॉल्ट', 'व्हॉल्ट'], photos: ['Photos', 'फ़ोटो', 'फोटो'], documents: ['Documents', 'दस्तावेज़', 'कागदपत्रे'], profile: ['Profile', 'प्रोफ़ाइल', 'प्रोफाइल'],
  search: ['Search documents, photos, people…', 'दस्तावेज़, फ़ोटो, लोग खोजें…', 'कागदपत्रे, फोटो, लोक शोधा…'], upload: ['Upload', 'अपलोड', 'अपलोड'], takePhoto: ['Take photo', 'फ़ोटो लें', 'फोटो काढा'], newVault: ['New vault', 'नया वॉल्ट', 'नवीन व्हॉल्ट'], askAI: ['Ask AI', 'AI से पूछें', 'AI ला विचारा'],
  morning: ['Good morning', 'सुप्रभात', 'सुप्रभात'], afternoon: ['Good afternoon', 'नमस्ते', 'नमस्कार'], evening: ['Good evening', 'शुभ संध्या', 'शुभ संध्याकाळ'],
  storage: ['Storage', 'स्टोरेज', 'स्टोरेज'], recent: ['Recently added', 'हाल में जोड़े गए', 'अलीकडे जोडलेले'], due: ['Renewals coming up', 'आने वाले नवीनीकरण', 'येणारे नूतनीकरण'], yourVaults: ['Your vaults', 'आपके वॉल्ट', 'तुमचे व्हॉल्ट'],
  members: ['Members', 'सदस्य', 'सदस्य'], activity: ['Activity', 'गतिविधि', 'हालचाल'], onlyYou: ['Only you', 'केवल आप', 'फक्त तुम्ही'], everyone: ['Everyone in this vault', 'इस वॉल्ट में सभी', 'या व्हॉल्टमधील सर्व'], selected: ['Selected people', 'चुने हुए लोग', 'निवडलेले लोक'],
  download: ['Download', 'डाउनलोड', 'डाउनलोड'], summarise: ['Summarise with AI', 'AI से सारांश', 'AI ने सारांश'], whoCanSee: ['Who can see this?', 'इसे कौन देख सकता है?', 'हे कोण पाहू शकते?'], save: ['Save', 'सहेजें', 'जतन करा'], cancel: ['Cancel', 'रद्द करें', 'रद्द करा'],
  askPlaceholder: ['Ask Dharohar — “when does my insurance renew?”', 'धरोहर से पूछें — “मेरा बीमा कब रिन्यू होगा?”', 'धरोहरला विचारा — “माझा विमा कधी नूतनीकरण?”'],
  invitedYou: ['invited you to', 'ने आपको आमंत्रित किया', 'यांनी तुम्हाला आमंत्रित केले'], accept: ['Accept', 'स्वीकारें', 'स्वीकारा'], decline: ['Decline', 'अस्वीकार', 'नाकारा'],
  quick: ['Quick actions', 'त्वरित कार्य', 'झटपट कृती'],
  dropHere: ['Drop files to upload', 'अपलोड के लिए फ़ाइलें छोड़ें', 'अपलोडसाठी फाइल्स सोडा'], nothingYet: ['Nothing here yet', 'अभी कुछ नहीं', 'अजून काही नाही'], all: ['All', 'सभी', 'सर्व'],
  cat_identity: ['Identity', 'पहचान', 'ओळख'], cat_property: ['Property', 'संपत्ति', 'मालमत्ता'], cat_insurance: ['Insurance', 'बीमा', 'विमा'], cat_finance: ['Finance', 'वित्त', 'वित्त'], cat_medical: ['Medical', 'चिकित्सा', 'वैद्यकीय'],
  cat_education: ['Education', 'शिक्षा', 'शिक्षण'], cat_vehicle: ['Vehicle', 'वाहन', 'वाहन'], cat_home: ['Home & bills', 'घर और बिल', 'घर आणि बिले'], cat_travel: ['Travel', 'यात्रा', 'प्रवास'], cat_other: ['Other', 'अन्य', 'इतर'],
  vt_partner: ['Partner', 'जीवनसाथी', 'जोडीदार'], vt_family: ['Family', 'परिवार', 'कुटुंब'], vt_siblings: ['Siblings', 'भाई-बहन', 'भावंडे'], vt_friends: ['Friends', 'दोस्त', 'मित्र'], vt_custom: ['Custom', 'कस्टम', 'सानुकूल'], vt_personal: ['Personal', 'व्यक्तिगत', 'वैयक्तिक'],
};
let LANG = 'en';
const li = () => Math.max(0, LANGS.findIndex(l => l[0] === LANG));
const t = k => (T[k] ? (T[k][li()] || T[k][0]) : k);
