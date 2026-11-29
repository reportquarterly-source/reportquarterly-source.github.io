import { GovtLevel, ImplementationIndicator, Province } from '../types/index.ts';
import { nepalData } from '../../nepalData.js';

export const PROVINCES: Province[] = [
  { id: 1, code: 'P1', name_np: 'कोशी प्रदेश', name_en: 'Koshi Province' },
  { id: 2, code: 'P2', name_np: 'मधेश प्रदेश', name_en: 'Madhesh Province' },
  { id: 3, code: 'P3', name_np: 'बागमती प्रदेश', name_en: 'Bagmati Province' },
  { id: 4, code: 'P4', name_np: 'गण्डकी प्रदेश', name_en: 'Gandaki Province' },
  { id: 5, code: 'P5', name_np: 'लुम्बिनी प्रदेश', name_en: 'Lumbini Province' },
  { id: 6, code: 'P6', name_np: 'कर्णाली प्रदेश', name_en: 'Karnali Province' },
  { id: 7, code: 'P7', name_np: 'सुदूरपश्चिम प्रदेश', name_en: 'Sudurpashchim Province' },
];

export interface DistrictSeed {
  id: number;
  province_id: number;
  geo_key: string;
  name_np: string;
  name_en: string;
}

// All 77 Districts mapped accurately to GeoJSON DISTRICT property keys
export const DISTRICTS_77: DistrictSeed[] = [
  // Province 1: Koshi (14)
  { id: 1, province_id: 1, geo_key: 'BHOJPUR', name_np: 'भोजपुर', name_en: 'Bhojpur' },
  { id: 2, province_id: 1, geo_key: 'DHANKUTA', name_np: 'धनकुटा', name_en: 'Dhankuta' },
  { id: 3, province_id: 1, geo_key: 'ILAM', name_np: 'इलाम', name_en: 'Ilam' },
  { id: 4, province_id: 1, geo_key: 'JHAPA', name_np: 'झापा', name_en: 'Jhapa' },
  { id: 5, province_id: 1, geo_key: 'KHOTANG', name_np: 'खोटाङ', name_en: 'Khotang' },
  { id: 6, province_id: 1, geo_key: 'MORANG', name_np: 'मोरङ', name_en: 'Morang' },
  { id: 7, province_id: 1, geo_key: 'OKHALDHUNGA', name_np: 'ओखलढुङ्गा', name_en: 'Okhaldhunga' },
  { id: 8, province_id: 1, geo_key: 'PANCHTHAR', name_np: 'पाँचथर', name_en: 'Panchthar' },
  { id: 9, province_id: 1, geo_key: 'SANKHUWASABHA', name_np: 'संखुवासभा', name_en: 'Sankhuwasabha' },
  { id: 10, province_id: 1, geo_key: 'SOLUKHUMBU', name_np: 'सोलुखुम्बु', name_en: 'Solukhumbu' },
  { id: 11, province_id: 1, geo_key: 'SUNSARI', name_np: 'सुनसरी', name_en: 'Sunsari' },
  { id: 12, province_id: 1, geo_key: 'TAPLEJUNG', name_np: 'ताप्लेजुङ', name_en: 'Taplejung' },
  { id: 13, province_id: 1, geo_key: 'TEHRATHUM', name_np: 'तेह्रथुम', name_en: 'Tehrathum' },
  { id: 14, province_id: 1, geo_key: 'UDAYAPUR', name_np: 'उदयपुर', name_en: 'Udayapur' },

  // Province 2: Madhesh (8)
  { id: 15, province_id: 2, geo_key: 'BARA', name_np: 'बारा', name_en: 'Bara' },
  { id: 16, province_id: 2, geo_key: 'DHANUSA', name_np: 'धनुषा', name_en: 'Dhanusha' },
  { id: 17, province_id: 2, geo_key: 'MAHOTTARI', name_np: 'महोत्तरी', name_en: 'Mahottari' },
  { id: 18, province_id: 2, geo_key: 'PARSA', name_np: 'पर्सा', name_en: 'Parsa' },
  { id: 19, province_id: 2, geo_key: 'RAUTAHAT', name_np: 'रौतहट', name_en: 'Rautahat' },
  { id: 20, province_id: 2, geo_key: 'SAPTARI', name_np: 'सप्तरी', name_en: 'Saptari' },
  { id: 21, province_id: 2, geo_key: 'SARLAHI', name_np: 'सर्लाही', name_en: 'Sarlahi' },
  { id: 22, province_id: 2, geo_key: 'SIRAHA', name_np: 'सिराहा', name_en: 'Siraha' },

  // Province 3: Bagmati (13)
  { id: 23, province_id: 3, geo_key: 'BHAKTAPUR', name_np: 'भक्तपुर', name_en: 'Bhaktapur' },
  { id: 24, province_id: 3, geo_key: 'CHITWAN', name_np: 'चितवन', name_en: 'Chitwan' },
  { id: 25, province_id: 3, geo_key: 'DHADING', name_np: 'धादिङ', name_en: 'Dhading' },
  { id: 26, province_id: 3, geo_key: 'DOLAKHA', name_np: 'दोलखा', name_en: 'Dolakha' },
  { id: 27, province_id: 3, geo_key: 'KATHMANDU', name_np: 'काठमाडौं', name_en: 'Kathmandu' },
  { id: 28, province_id: 3, geo_key: 'KAVREPALANCHOWK', name_np: 'काभ्रेपलाञ्चोक', name_en: 'Kavrepalanchowk' },
  { id: 29, province_id: 3, geo_key: 'LALITPUR', name_np: 'ललितपुर', name_en: 'Lalitpur' },
  { id: 30, province_id: 3, geo_key: 'MAKWANPUR', name_np: 'मकवानपुर', name_en: 'Makwanpur' },
  { id: 31, province_id: 3, geo_key: 'NUWAKOT', name_np: 'नुवाकोट', name_en: 'Nuwakot' },
  { id: 32, province_id: 3, geo_key: 'RAMECHHAP', name_np: 'रामेछाप', name_en: 'Ramechhap' },
  { id: 33, province_id: 3, geo_key: 'RASUWA', name_np: 'रसुवा', name_en: 'Rasuwa' },
  { id: 34, province_id: 3, geo_key: 'SINDHULI', name_np: 'सिन्धुली', name_en: 'Sindhuli' },
  { id: 35, province_id: 3, geo_key: 'SINDHUPALCHOK', name_np: 'सिन्धुपाल्चोक', name_en: 'Sindhupalchowk' },

  // Province 4: Gandaki (11)
  { id: 36, province_id: 4, geo_key: 'BAGLUNG', name_np: 'बागलुङ', name_en: 'Baglung' },
  { id: 37, province_id: 4, geo_key: 'GORKHA', name_np: 'गोरखा', name_en: 'Gorkha' },
  { id: 38, province_id: 4, geo_key: 'KASKI', name_np: 'कास्की', name_en: 'Kaski' },
  { id: 39, province_id: 4, geo_key: 'LAMJUNG', name_np: 'लमजुङ', name_en: 'Lamjung' },
  { id: 40, province_id: 4, geo_key: 'MANANG', name_np: 'मनाङ', name_en: 'Manang' },
  { id: 41, province_id: 4, geo_key: 'MUSTANG', name_np: 'मुस्ताङ', name_en: 'Mustang' },
  { id: 42, province_id: 4, geo_key: 'MYAGDI', name_np: 'म्याग्दी', name_en: 'Myagdi' },
  { id: 43, province_id: 4, geo_key: 'NAWALPUR', name_np: 'नवलपुर (बर्दघाट सुस्ता पूर्व)', name_en: 'Nawalpur' },
  { id: 44, province_id: 4, geo_key: 'PARBAT', name_np: 'पर्वत', name_en: 'Parbat' },
  { id: 45, province_id: 4, geo_key: 'SYANGJA', name_np: 'स्याङ्जा', name_en: 'Syangja' },
  { id: 46, province_id: 4, geo_key: 'TANAHU', name_np: 'तनहुँ', name_en: 'Tanahun' },

  // Province 5: Lumbini (12)
  { id: 47, province_id: 5, geo_key: 'ARGHAKHANCHI', name_np: 'अर्घाखाँची', name_en: 'Arghakhanchi' },
  { id: 48, province_id: 5, geo_key: 'BANKE', name_np: 'बाँके', name_en: 'Banke' },
  { id: 49, province_id: 5, geo_key: 'BARDIYA', name_np: 'बर्दिया', name_en: 'Bardiya' },
  { id: 50, province_id: 5, geo_key: 'DANG', name_np: 'दाङ', name_en: 'Dang' },
  { id: 51, province_id: 5, geo_key: 'EASTERN RUKUM', name_np: 'पूर्वी रुकुम', name_en: 'Eastern Rukum' },
  { id: 52, province_id: 5, geo_key: 'GULMI', name_np: 'गुल्मी', name_en: 'Gulmi' },
  { id: 53, province_id: 5, geo_key: 'KAPILVASTU', name_np: 'कपिलवस्तु', name_en: 'Kapilvastu' },
  { id: 54, province_id: 5, geo_key: 'PALPA', name_np: 'पाल्पा', name_en: 'Palpa' },
  { id: 55, province_id: 5, geo_key: 'PARASI', name_np: 'परासी (बर्दघाट सुस्ता पश्चिम)', name_en: 'Parasi' },
  { id: 56, province_id: 5, geo_key: 'PYUTHAN', name_np: 'प्युठान', name_en: 'Pyuthan' },
  { id: 57, province_id: 5, geo_key: 'ROLPA', name_np: 'रोल्पा', name_en: 'Rolpa' },
  { id: 58, province_id: 5, geo_key: 'RUPANDEHI', name_np: 'रुपन्देही', name_en: 'Rupandehi' },

  // Province 6: Karnali (10)
  { id: 59, province_id: 6, geo_key: 'DAILEKH', name_np: 'दैलेख', name_en: 'Dailekh' },
  { id: 60, province_id: 6, geo_key: 'DOLPA', name_np: 'डोल्पा', name_en: 'Dolpa' },
  { id: 61, province_id: 6, geo_key: 'HUMLA', name_np: 'हुम्ला', name_en: 'Humla' },
  { id: 62, province_id: 6, geo_key: 'JAJARKOT', name_np: 'जाजरकोट', name_en: 'Jajarkot' },
  { id: 63, province_id: 6, geo_key: 'JUMLA', name_np: 'जुम्ला', name_en: 'Jumla' },
  { id: 64, province_id: 6, geo_key: 'KALIKOT', name_np: 'कालिकोट', name_en: 'Kalikot' },
  { id: 65, province_id: 6, geo_key: 'MUGU', name_np: 'मुगु', name_en: 'Mugu' },
  { id: 66, province_id: 6, geo_key: 'SALYAN', name_np: 'सल्यान', name_en: 'Salyan' },
  { id: 67, province_id: 6, geo_key: 'SURKHET', name_np: 'सुर्खेत', name_en: 'Surkhet' },
  { id: 68, province_id: 6, geo_key: 'WESTERN RUKUM', name_np: 'पश्चिम रुकुम', name_en: 'Western Rukum' },

  // Province 7: Sudurpashchim (9)
  { id: 69, province_id: 7, geo_key: 'ACHHAM', name_np: 'अछाम', name_en: 'Achham' },
  { id: 70, province_id: 7, geo_key: 'BAITADI', name_np: 'बैतडी', name_en: 'Baitadi' },
  { id: 71, province_id: 7, geo_key: 'BAJHANG', name_np: 'बझाङ', name_en: 'Bajhang' },
  { id: 72, province_id: 7, geo_key: 'BAJURA', name_np: 'बाजुरा', name_en: 'Bajura' },
  { id: 73, province_id: 7, geo_key: 'DADELDHURA', name_np: 'डडेलधुरा', name_en: 'Dadeldhura' },
  { id: 74, province_id: 7, geo_key: 'DARCHULA', name_np: 'दार्चुला', name_en: 'Darchula' },
  { id: 75, province_id: 7, geo_key: 'DOTI', name_np: 'डोटी', name_en: 'Doti' },
  { id: 76, province_id: 7, geo_key: 'KAILALI', name_np: 'कैलाली', name_en: 'Kailali' },
  { id: 77, province_id: 7, geo_key: 'KANCHANPUR', name_np: 'कञ्चनपुर', name_en: 'Kanchanpur' },
];

export const OFFICIAL_INDICATORS: ImplementationIndicator[] = [
  {
    id: 1,
    indicator_no: 1,
    title_np: 'प्रदान हुने सबै सार्वजनिक सेवाको पहिचान गरी प्रत्येक सेवाका लागि छुट्टै निवेदन ढाँचा तयार गरिएको।',
    title_en: 'All public services identified and a separate application template prepared for each service.',
    is_required: true,
  },
  {
    id: 2,
    indicator_no: 2,
    title_np: 'ढाँचामा सेवा/निवेदक/मागको विवरण, स्वघोषणा, दस्तुर, हस्ताक्षर, आवश्यक कागजात सूची र कार्यालय प्रयोजनका विवरण छन्; नेपालीमा/विद्युतीय रूपमा उपलब्ध',
    title_en: 'Template includes service/applicant/request details, self-declaration, fee, signature, required documents list, and official use section; available in Nepali/electronic format.',
    is_required: true,
  },
  {
    id: 3,
    indicator_no: 3,
    title_np: 'कार्यालय प्रमुखबाट ढाँचा स्वीकृत भई सोही ढाँचाको प्रयोग/कार्यान्वयन गरिएको।',
    title_en: 'Templates approved by the Office Head and implemented in actual service delivery.',
    is_required: true,
  },
  {
    id: 4,
    indicator_no: 4,
    title_np: 'स्वीकृत ढाँचा कार्यालयमा सार्वजनिक रूपमा राखिएको र सेवाग्राहीलाई निःशुल्क उपलब्ध',
    title_en: 'Approved templates publicly displayed in the office and provided free of cost to service seekers.',
    is_required: true,
  },
  {
    id: 5,
    indicator_no: 5,
    title_np: 'ढाँचा वेबसाइट/विद्युतीय माध्यममा डाउनलोड वा प्रयोग गर्न मिल्ने गरी राखिएको; सेवा प्रक्रिया, कागजात, शुल्क/दस्तुर र समयसीमा सार्वजनिक गरिएको',
    title_en: 'Templates uploaded to website/digital portal for download or use; service process, documents, fee, and timeline publicized.',
    is_required: true,
  },
  {
    id: 6,
    indicator_no: 6,
    title_np: 'निवेदनको विवरण अद्यावधिक, नियमित समीक्षा/अनुगमन र समस्या समाधानको व्यवस्था गरिएको',
    title_en: 'Application records updated, regular review/monitoring and grievance/problem resolution mechanism established.',
    is_required: true,
  },
  {
    id: 7,
    indicator_no: 7,
    title_np: 'नागरिक बडापत्र अद्यावधिक गरिएको',
    title_en: 'Citizen Charter updated in alignment with the directive.',
    is_required: true,
  },
  {
    id: 8,
    indicator_no: 8,
    title_np: 'सेवाग्राही सहायता कक्ष स्थापना गरिएको र सोका लागि कम्प्युटर, प्रिन्टर वा Digital Kiosk को व्यवस्था गरिएको',
    title_en: 'Service seeker help desk established with computer, printer, or Digital Kiosk.',
    is_required: true,
  },
  {
    id: 9,
    indicator_no: 9,
    title_np: 'कार्यालय परिसर वा कार्यालय वरिपरि निवेदन तयार गर्न, कागजात मिलाउन वा सेवा प्राप्त गराइदिन अनधिकृत व्यक्ति वा संस्थाले शुल्क लिएर वा नलिएर गर्ने कुरा बन्देज गरिएको',
    title_en: 'Unauthorized individuals/entities strictly prohibited from preparing applications or brokering services with or without fee within or around office premises.',
    is_required: true,
  },
];

const ministryDetails = new Map<string, { id: number; code: string; name_en: string }>([
  ['प्रधानमन्त्री तथा मन्त्रिपरिषद्को कार्यालय', { id: 1, code: 'OPMCM', name_en: 'Office of the Prime Minister and Council of Ministers' }],
  ['गृह मन्त्रालय', { id: 2, code: 'MOHA', name_en: 'Ministry of Home Affairs' }],
  ['अर्थ मन्त्रालय', { id: 3, code: 'MOF', name_en: 'Ministry of Finance' }],
  ['भूमि व्यवस्था, सहकारी, सङ्घीय मामिला तथा सामान्य प्रशासन मन्त्रालय', { id: 4, code: 'MOFAGA', name_en: 'Ministry of Land Management, Cooperatives, Federal Affairs and General Administration' }],
  ['परराष्ट्र मन्त्रालय', { id: 5, code: 'MOFA', name_en: 'Ministry of Foreign Affairs' }],
  ['पूर्वाधार विकास मन्त्रालय', { id: 6, code: 'MOPIT', name_en: 'Ministry of Infrastructure Development' }],
  ['स्वास्थ्य तथा खाद्य स्वच्छता मन्त्रालय', { id: 7, code: 'MOHP', name_en: 'Ministry of Health and Food Hygiene' }],
  ['शिक्षा तथा खेलकुद मन्त्रालय', { id: 8, code: 'MOEST', name_en: 'Ministry of Education and Sports' }],
  ['कृषि, वन तथा पर्यावरण मन्त्रालय', { id: 9, code: 'MOALD', name_en: 'Ministry of Agriculture, Forests and Environment' }],
  ['उद्योग, वाणिज्य तथा आपूर्ति मन्त्रालय', { id: 10, code: 'MOICS', name_en: 'Ministry of Industry, Commerce and Supplies' }],
  ['ऊर्जा, जलस्रोत तथा सिंचाइ मन्त्रालय', { id: 11, code: 'MOEWRI', name_en: 'Ministry of Energy, Water Resources and Irrigation' }],
  ['कानून, न्याय तथा संसदीय मामिला मन्त्रालय', { id: 12, code: 'MOLJPA', name_en: 'Ministry of Law, Justice and Parliamentary Affairs' }],
]);

const provinceNames = new Set(Object.values(nepalData.PROVINCE));

export const MINISTRIES_SEED: Array<{
  id: number;
  code: string;
  name_np: string;
  name_en: string;
  govt_level: GovtLevel;
}> = nepalData.MINISTRIES.map((name_np, index) => {
  const knownMinistry = ministryDetails.get(name_np);
  const id = knownMinistry?.id ?? 100 + index;

  return {
    id,
    code: knownMinistry?.code ?? `NEPAL_${id}`,
    name_np,
    name_en: knownMinistry?.name_en ?? name_np,
    govt_level: provinceNames.has(name_np) ? 'provincial' : 'federal',
  };
});

const departmentNamesByMinistry: Record<string, Array<{ name_np: string; name_en: string }>> = {
  'प्रधानमन्त्री तथा मन्त्रिपरिषद्को कार्यालय': [
    { name_np: 'राष्ट्रिय अनुसन्धान विभाग', name_en: 'National Investigation Department' },
    { name_np: 'सम्पत्ति शुद्धीकरण अनुसन्धान विभाग', name_en: 'Department of Money Laundering Investigation' },
    { name_np: 'नेपाल ट्रष्टको कार्यालय', name_en: 'Office of the Nepal Trust' },
    { name_np: 'सार्वजनिक खरिद अनुगमन कार्यालय', name_en: 'Public Procurement Monitoring Office' },
  ],
  'अर्थ मन्त्रालय': [
    { name_np: 'महालेखा नियन्त्रक कार्यालय', name_en: 'Financial Comptroller General Office' },
    { name_np: 'भन्सार विभाग', name_en: 'Department of Customs' },
    { name_np: 'आन्तरिक राजस्व विभाग', name_en: 'Inland Revenue Department' },
    { name_np: 'सार्वजनिक वित्त व्यवस्थापन तालिम केन्द्र', name_en: 'Public Financial Management Training Center' },
    { name_np: 'सार्वजनिक ऋण व्यवस्थापन कार्यालय', name_en: 'Public Debt Management Office' },
  ],
  'उद्योग, वाणिज्य तथा आपूर्ति मन्त्रालय': [
    { name_np: 'उद्योग विभाग', name_en: 'Department of Industry' },
    { name_np: 'वाणिज्य, आपूर्ति तथा उपभोक्ता संरक्षण विभाग', name_en: 'Department of Commerce, Supplies and Consumer Protection' },
    { name_np: 'नेपाल गुणस्तर तथा नापतौल विभाग', name_en: 'Nepal Bureau of Standards and Metrology' },
    { name_np: 'खानी तथा भूगर्भ विभाग', name_en: 'Department of Mines and Geology' },
    { name_np: 'नेपाल प्रत्यायन केन्द्र', name_en: 'Nepal Accreditation Centre' },
  ],
  'ऊर्जा, जलस्रोत तथा सिंचाइ मन्त्रालय': [
    { name_np: 'विद्युत विकास विभाग', name_en: 'Department of Electricity Development' },
    { name_np: 'जलस्रोत तथा सिँचाइ विभाग', name_en: 'Department of Water Resources and Irrigation' },
    { name_np: 'जल तथा मौसम विज्ञान विभाग', name_en: 'Department of Hydrology and Meteorology' },
  ],
  'कानून, न्याय तथा संसदीय मामिला मन्त्रालय': [
    { name_np: 'नेपाल कानून आयोग', name_en: 'Nepal Law Commission' },
    { name_np: 'न्याय सेवा तालिम केन्द्र', name_en: 'Judicial Service Training Center' },
  ],
  'कृषि, वन तथा पर्यावरण मन्त्रालय': [
    { name_np: 'कृषि विभाग', name_en: 'Department of Agriculture' },
    { name_np: 'पशु सेवा विभाग', name_en: 'Department of Livestock Services' },
    { name_np: 'वन विभाग', name_en: 'Department of Forests and Soil Conservation' },
    { name_np: 'राष्ट्रिय निकुञ्ज तथा वन्यजन्तु संरक्षण विभाग', name_en: 'Department of National Parks and Wildlife Conservation' },
    { name_np: 'वनस्पति विभाग', name_en: 'Department of Plant Resources' },
    { name_np: 'वन तथा भू-संरक्षण विभाग', name_en: 'Department of Forests and Soil Conservation' },
    { name_np: 'वातावरण विभाग', name_en: 'Department of Environment' },
  ],
  'गृह मन्त्रालय': [
    { name_np: 'अध्यागमन विभाग', name_en: 'Department of Immigration' },
    { name_np: 'राष्ट्रिय परिचयपत्र तथा पञ्जीकरण विभाग', name_en: 'Department of National ID and Civil Registration' },
    { name_np: 'कारागार व्यवस्थापन विभाग', name_en: 'Department of Prison Management' },
    { name_np: 'कसूरजन्य सम्पत्ति व्यवस्थापन विभाग', name_en: 'Department of Criminal Property Management' },
  ],
  'परराष्ट्र मन्त्रालय': [
    { name_np: 'राहदानी विभाग', name_en: 'Department of Passports' },
    { name_np: 'कन्सुलर सेवा विभाग', name_en: 'Department of Consular Services' },
  ],
  'पूर्वाधार विकास मन्त्रालय': [
    { name_np: 'सडक विभाग', name_en: 'Department of Roads' },
    { name_np: 'रेल विभाग', name_en: 'Department of Railways' },
    { name_np: 'यातायात व्यवस्था विभाग', name_en: 'Department of Transport Management' },
    { name_np: 'शहरी विकास तथा भवन निर्माण विभाग', name_en: 'Department of Urban Development and Building Construction' },
    { name_np: 'स्थानीय पूर्वाधार विकास विभाग', name_en: 'Department of Local Infrastructure Development' },
    { name_np: 'खानेपानी तथा ढल व्यवस्थापन विभाग', name_en: 'Department of Water Supply and Sewerage Management' },
  ],
  'भूमि व्यवस्था, सहकारी, सङ्घीय मामिला तथा सामान्य प्रशासन मन्त्रालय': [
    { name_np: 'नापी विभाग', name_en: 'Department of Survey' },
    { name_np: 'भूमि व्यवस्थापन तथा अभिलेख विभाग', name_en: 'Department of Land Management and Archive' },
    { name_np: 'सहकारी विभाग', name_en: 'Department of Cooperatives' },
    { name_np: 'राष्ट्रिय किताबखाना', name_en: 'National Civil Personnel Records Office' },
  ],
  'महिला, बालबालिका, लैङ्गिक तथा यौनिक अल्पसङ्ख्यक र सामाजिक सुरक्षा मन्त्रालय': [
    { name_np: 'महिला तथा बालबालिका विभाग', name_en: 'Department of Women and Children' },
  ],
  'युवा, श्रम तथा रोजगार मन्त्रालय': [
    { name_np: 'श्रम तथा व्यवसायजन्य सुरक्षा विभाग', name_en: 'Department of Labour and Occupational Safety' },
    { name_np: 'वैदेशिक रोजगार विभाग', name_en: 'Department of Foreign Employment' },
    { name_np: 'राष्ट्रिय व्यावसायिक प्रशिक्षण प्रतिष्ठान', name_en: 'National Vocational Training Institute' },
  ],
  'शिक्षा तथा खेलकुद मन्त्रालय': [
    { name_np: 'शिक्षा तथा मानव स्रोत विकास केन्द्र', name_en: 'Center for Education and Human Resource Development' },
    { name_np: 'पाठ्यक्रम विकास केन्द्र', name_en: 'Curriculum Development Center' },
    { name_np: 'राष्ट्रिय परीक्षा बोर्ड', name_en: 'National Examination Board' },
    { name_np: 'शिक्षा विभाग', name_en: 'Department of Education' },
  ],
  'सूचना तथा सञ्चार मन्त्रालय': [
    { name_np: 'सूचना तथा प्रसारण विभाग', name_en: 'Department of Information and Broadcasting' },
    { name_np: 'हुलाक सेवा विभाग', name_en: 'Department of Postal Services' },
    { name_np: 'सूचना प्रविधि विभाग', name_en: 'Department of Information Technology' },
  ],
  'संस्कृति, पर्यटन तथा नागरिक उड्डयन मन्त्रालय': [
    { name_np: 'पुरातत्त्व विभाग', name_en: 'Department of Archaeology' },
    { name_np: 'पर्यटन विभाग', name_en: 'Department of Tourism' },
  ],
  'स्वास्थ्य तथा खाद्य स्वच्छता मन्त्रालय': [
    { name_np: 'स्वास्थ्य सेवा विभाग', name_en: 'Department of Health Services' },
    { name_np: 'औषधि व्यवस्था विभाग', name_en: 'Department of Drug Administration' },
    { name_np: 'आयुर्वेद तथा वैकल्पिक चिकित्सा विभाग', name_en: 'Department of Ayurveda and Alternative Medicine' },
    { name_np: 'खाद्य प्रविधि तथा गुण नियन्त्रण विभाग', name_en: 'Department of Food Technology and Quality Control' },
  ],
};

export const DEPARTMENTS_SEED = Object.entries(departmentNamesByMinistry).flatMap(([ministryName, departments], index) => {
  const ministry = MINISTRIES_SEED.find(({ name_np }) => name_np === ministryName);
  if (!ministry) {
    throw new Error(`Department seed references unknown ministry: ${ministryName}`);
  }
  return departments.map((department, departmentIndex) => ({
    id: 1000 + index * 100 + departmentIndex,
    ministry_id: ministry.id,
    ...department,
  }));
});

export interface LocalLevelSeed {
  id: number;
  district_id: number;
  type_np: string;
  name_np: string;
  name_en: string;
}

const normalizeName = (value: string) => value.normalize('NFC').replace(/\s+/g, ' ').trim();

const districtAliases = new Map<string, string>([
  ['बाग्लुङ', 'बागलुङ'],
  ['सिरहा', 'सिराहा'],
  ['नवलपरासी (बर्दघाट सुस्ता पूर्व)', 'नवलपुर (बर्दघाट सुस्ता पूर्व)'],
  ['नवलपरासी (बर्दघाट सुस्ता पश्चिम)', 'परासी (बर्दघाट सुस्ता पश्चिम)'],
  ['रुकुम पूर्व', 'पूर्वी रुकुम'],
  ['डडेल्धुरा', 'डडेलधुरा'],
]);

const districtIdByName = new Map(DISTRICTS_77.map((district) => [normalizeName(district.name_np), district.id]));

const legacyLocalLevelIds = new Map<string, number>([
  ['27:काठमाडौं', 1],
  ['29:ललितपुर', 2],
  ['23:भक्तपुर', 3],
  ['38:पोखरा लेखनाथ', 4],
  ['6:विराटनगर', 5],
  ['18:वीरगन्ज', 6],
  ['24:भरतपुर', 7],
  ['16:जनकपुरधाम', 8],
  ['58:बुटवल', 9],
  ['48:नेपालगन्ज', 10],
  ['76:धनगढी', 11],
  ['67:वीरेन्द्रनगर', 12],
  ['74:महाकाली', 13],
  ['74:ब्यास', 14],
  ['4:भद्रपुर', 15],
  ['11:इटहरी', 16],
  ['30:हेटौंडा', 17],
  ['50:घोराही', 18],
  ['63:चन्दननाथ', 19],
  ['41:घरापझोङ', 20],
  ['77:भीमदत्त', 21],
  ['15:कलैया', 22],
  ['37:गोरखा', 23],
  ['61:सिमकोट', 24],
]);

const localNameAliases = new Map<string, string>([
  ['38:पोखरा', '38:पोखरा लेखनाथ'],
  ['18:वीरगञ्ज', '18:वीरगन्ज'],
  ['48:नेपालगञ्ज', '48:नेपालगन्ज'],
  ['41:घरपझोङ', '41:घरापझोङ'],
]);

export function getLocalLevelKey(districtId: number, name: string): string {
  const baseName = normalizeName(name).replace(/(?:महानगरपालिका|उपमहानगरपालिका|नगरपालिका|गाउँपालिका)$/, '').trim();
  const key = `${districtId}:${baseName}`;
  return localNameAliases.get(key) ?? key;
}

let nextLocalLevelId = 25;

export const LOCAL_LEVELS_SEED: LocalLevelSeed[] = Object.values(nepalData.MUNICIPALITIES).flatMap(
  (districts) =>
    Object.entries(districts).flatMap(([districtName, localLevels]) => {
      const canonicalDistrictName = districtAliases.get(normalizeName(districtName)) ?? normalizeName(districtName);
      const districtId = districtIdByName.get(canonicalDistrictName);
      if (districtId === undefined) {
        throw new Error(`Unknown district in nepalData.js: ${districtName}`);
      }

      return localLevels.map((name_np) => {
        const key = getLocalLevelKey(districtId, name_np);
        const id = legacyLocalLevelIds.get(key) ?? nextLocalLevelId++;
        return {
          id,
          district_id: districtId,
          type_np: 'स्थानीय तह',
          name_np,
          name_en: name_np,
        };
      });
    })
);
