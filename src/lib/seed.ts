/**
 * Sample cases for the demo. All people, khasra numbers and mobile numbers
 * are invented. Dates are relative to the moment of seeding so the work-list
 * always has something overdue, something due today and something fresh.
 */
import type { ActionKey, AiUse, Doc, FieldData, Neighbour, NoticeData, Stage, Status } from "./types";

const DAY = 86_400_000;
const PATWARI = "रमेश अहिरवार";
const TEHSILDAR = "सुनीता वर्मा";

export function ymdIST(d: Date): string {
  return new Date(d.getTime() + 5.5 * 3_600_000).toISOString().slice(0, 10);
}

function docs(missing: string[] = []): Doc[] {
  return [
    { key: "khasra", label: "खसरे की नकल" },
    { key: "naksha", label: "नक्शे की प्रतिलिपि" },
    { key: "challan", label: "सीमांकन शुल्क का चालान" },
    { key: "id", label: "पहचान पत्र (आधार/समग्र)" },
  ].map((d) => ({ ...d, submitted: !missing.includes(d.key) }));
}

type Ev = [daysAgo: number, who: "a" | "p" | "t", action: ActionKey | "submitted", from: Stage | null, to: Stage | null, note: string, ai?: AiUse];

interface SeedCase {
  no: string;
  name: string;
  father: string;
  mobile: string;
  village: string;
  khasra: string;
  area: number;
  category: string;
  reason: string;
  statement: string;
  fee: boolean;
  crop?: boolean;
  missing?: string[];
  neighbours: Neighbour[];
  stage: Stage;
  status: Status;
  rework?: boolean;
  submitted: number; // days ago
  dueIn: number; // days from now (negative = overdue)
  visitIn?: number; // days from now
  field?: FieldData;
  order?: string;
  orderNo?: string;
  events: Ev[];
}

const n = (name: string, khasra: string, side: string): Neighbour => ({ name, khasra, side });

function noticeText(c: SeedCase, date: string): string {
  return `सूचना पत्र\n\nआवेदक ${c.name} पिता ${c.father}, ग्राम ${c.village} के आवेदन पर खसरा क्र. ${c.khasra} (रकबा ${c.area} हे.) का सीमांकन दिनांक ${date} को प्रातः 11:00 बजे मौके पर किया जाएगा। आवेदक एवं सभी सरहदी कृषक अपने भूमि संबंधी अभिलेखों के साथ नियत समय पर उपस्थित रहें। अनुपस्थिति की दशा में कार्यवाही एकपक्षीय की जाएगी।\n\n${PATWARI}, पटवारी हल्का क्र. 23`;
}

const CASES: SeedCase[] = [
  {
    no: "0418", name: "रामकिशोर मीणा", father: "स्व. गोपाल मीणा", mobile: "98260 55012",
    village: "फंदा कलां", khasra: "214/1", area: 1.214, category: "अन्य पिछड़ा वर्ग",
    reason: "पड़ोसी से मेड़ का विवाद",
    statement: "मेरी भूमि खसरा क्र. 214/1 की पूर्व दिशा की मेड़ पड़ोसी कृषक ने पिछली जुताई में तोड़ दी है और करीब दो हाथ अंदर तक बुवाई कर ली है। कृपया मेरी भूमि का सीमांकन कर सीमा चिन्ह लगवाने की कृपा करें।",
    fee: true, neighbours: [n("जगदीश मीणा", "214/2", "पूर्व"), n("हीरालाल कुशवाह", "213", "उत्तर"), n("शासकीय रास्ता", "—", "पश्चिम")],
    stage: "scrutiny", status: "pending", submitted: 1, dueIn: 37,
    events: [[1, "a", "submitted", null, "scrutiny", "लोक सेवा केंद्र फंदा से आवेदन प्राप्त"]],
  },
  {
    no: "0415", name: "शांति बाई कुशवाह", father: "पति रामस्वरूप कुशवाह", mobile: "97531 20488",
    village: "रातीबड़", khasra: "88/3", area: 0.607, category: "अन्य पिछड़ा वर्ग",
    reason: "बाड़ (फेंसिंग) लगाने से पूर्व",
    statement: "मुझे अपने खेत में तार फेंसिंग करानी है। बाद में कोई विवाद न हो इसलिए पहले सीमांकन कराना चाहती हूँ। नक्शा मेरे पास नहीं है, पटवारी जी के पास होगा।",
    fee: false, missing: ["naksha", "challan"],
    neighbours: [n("मुन्नालाल साहू", "88/2", "दक्षिण"), n("रईस खान", "89", "पूर्व")],
    stage: "scrutiny", status: "pending", submitted: 3, dueIn: 35,
    events: [[3, "a", "submitted", null, "scrutiny", "लोक सेवा केंद्र रातीबड़ से आवेदन प्राप्त"]],
  },
  {
    no: "0409", name: "देवेंद्र सिंह राजपूत", father: "भंवर सिंह राजपूत", mobile: "94250 71936",
    village: "नीलबड़", khasra: "301", area: 2.023, category: "सामान्य",
    reason: "भूमि विक्रय से पूर्व",
    statement: "खसरा 301 की भूमि बेचने का सौदा हुआ है। क्रेता ने रजिस्ट्री से पहले सीमांकन की मांग की है।",
    fee: false, missing: ["challan"],
    neighbours: [n("ओमप्रकाश राजपूत", "300", "उत्तर"), n("सीताराम पाल", "302/1", "दक्षिण")],
    stage: "scrutiny", status: "with_applicant", submitted: 8, dueIn: 30,
    events: [
      [8, "a", "submitted", null, "scrutiny", "लोक सेवा केंद्र नीलबड़ से आवेदन प्राप्त"],
      [6, "p", "return_applicant", "scrutiny", "scrutiny", "आवेदन के साथ सीमांकन शुल्क का चालान संलग्न नहीं है। कृपया शुल्क जमा कर चालान की प्रति लोक सेवा केंद्र में दें, उसके बाद तिथि तय की जाएगी।", "edited"],
    ],
  },
  {
    no: "0402", name: "गीता बाई अहिरवार", father: "पति कैलाश अहिरवार", mobile: "88170 43321",
    village: "बरखेड़ा नाथू", khasra: "56/2", area: 0.809, category: "अनुसूचित जाति",
    reason: "अतिक्रमण की आशंका",
    statement: "मेरे खेत की पश्चिम दिशा में पड़ोसी ने पत्थर की मुंडेर बनाना शुरू कर दिया है जो मुझे मेरी जमीन के अंदर लगती है। मैं अकेली महिला हूँ, कृपया जल्दी नाप कराएँ।",
    fee: true, neighbours: [n("बृजमोहन शर्मा", "56/1", "पश्चिम"), n("नर्मदा प्रसाद", "57", "उत्तर")],
    stage: "notice", status: "pending", submitted: 12, dueIn: 26,
    events: [
      [12, "a", "submitted", null, "scrutiny", "लोक सेवा केंद्र से आवेदन प्राप्त"],
      [10, "p", "forward_scrutiny", "scrutiny", "notice", "अभिलेख से मिलान सही। अ.जा. वर्ग, 10 एकड़ से कम भूमि — शुल्क से छूट।"],
    ],
  },
  {
    no: "0397", name: "मोहम्मद सलीम खान", father: "अब्दुल रशीद खान", mobile: "99770 18254",
    village: "ईंटखेड़ी", khasra: "142", area: 1.619, category: "अन्य पिछड़ा वर्ग",
    reason: "बंटवारे के बाद हिस्से की पहचान",
    statement: "भाइयों में बंटवारा हो चुका है, मेरे हिस्से की भूमि खसरा 142 का सीमांकन कराना है। अभी खेत में गेहूँ की फसल खड़ी है।",
    fee: true, crop: true,
    neighbours: [n("मोहम्मद नईम खान", "143", "पूर्व"), n("रामबाबू लोधी", "141", "पश्चिम"), n("नहर", "—", "दक्षिण")],
    stage: "notice", status: "pending", submitted: 15, dueIn: 23,
    events: [
      [15, "a", "submitted", null, "scrutiny", "लोक सेवा केंद्र से आवेदन प्राप्त"],
      [13, "p", "forward_scrutiny", "scrutiny", "notice", "दस्तावेज़ पूर्ण। खेत में गेहूँ की फसल खड़ी है, कटाई के बाद की तिथि देनी होगी।"],
    ],
  },
  {
    no: "0388", name: "हरिनारायण पाटीदार", father: "शिवनारायण पाटीदार", mobile: "98930 66140",
    village: "मुगालिया छाप", khasra: "19/4", area: 2.428, category: "अन्य पिछड़ा वर्ग",
    reason: "पड़ोसी से मेड़ का विवाद",
    statement: "उत्तर दिशा के पड़ोसी के साथ मेड़ को लेकर दो साल से कहा-सुनी चल रही है। पंचायत में भी बात हुई पर हल नहीं निकला।",
    fee: true, neighbours: [n("दिनेश पाटीदार", "19/3", "उत्तर"), n("कन्हैयालाल मालवीय", "20", "पूर्व"), n("ग्राम पंचायत चरनोई", "18", "दक्षिण")],
    stage: "field", status: "pending", submitted: 20, dueIn: 12, visitIn: 0,
    events: [
      [20, "a", "submitted", null, "scrutiny", "लोक सेवा केंद्र से आवेदन प्राप्त"],
      [18, "p", "forward_scrutiny", "scrutiny", "notice", "दस्तावेज़ पूर्ण, अभिलेख से मिलान सही।"],
      [7, "p", "issue_notice", "notice", "field", "आवेदक व 3 सरहदी कृषकों को सूचना जारी।", "used"],
    ],
  },
  {
    no: "0379", name: "कमला बाई लोधी", father: "पति हल्केराम लोधी", mobile: "96300 27715",
    village: "सेमरी", khasra: "73", area: 0.405, category: "अन्य पिछड़ा वर्ग",
    reason: "बाड़ (फेंसिंग) लगाने से पूर्व",
    statement: "सब्ज़ी की बाड़ी के चारों ओर फेंसिंग करानी है, इसलिए नाप कराना है।",
    fee: true, neighbours: [n("भैयालाल लोधी", "72", "पश्चिम"), n("शासकीय नाला", "—", "पूर्व")],
    stage: "field", status: "pending", submitted: 17, dueIn: 21, visitIn: 2,
    events: [
      [17, "a", "submitted", null, "scrutiny", "लोक सेवा केंद्र से आवेदन प्राप्त"],
      [16, "p", "forward_scrutiny", "scrutiny", "notice", "दस्तावेज़ पूर्ण।"],
      [5, "p", "issue_notice", "notice", "field", "आवेदक व सरहदी कृषक को सूचना जारी।", "edited"],
    ],
  },
  {
    no: "0361", name: "भगवान सिंह गुर्जर", father: "नाथू सिंह गुर्जर", mobile: "97130 50921",
    village: "कोलूखेड़ी", khasra: "405/2", area: 1.012, category: "अन्य पिछड़ा वर्ग",
    reason: "अतिक्रमण की आशंका",
    statement: "दक्षिण दिशा के पड़ोसी ने मेरी भूमि में टीन शेड बना लिया है। सीमांकन कर कब्ज़ा हटवाया जाए।",
    fee: true, neighbours: [n("रघुवीर गुर्जर", "405/1", "दक्षिण"), n("प्रेमनारायण सेन", "406", "पूर्व")],
    stage: "field", status: "pending", rework: true, submitted: 36, dueIn: 2, visitIn: -8,
    field: {
      measured_area_ha: 0.98, encroachment: true,
      encroachment_detail: "दक्षिण दिशा में खसरा 405/1 के कृषक रघुवीर गुर्जर का टीन शेड लगभग 0.032 हे. भूमि पर बना पाया गया।",
      present: "आवेदक भगवान सिंह, पूर्व दिशा के कृषक प्रेमनारायण सेन", witnesses: "सरपंच प्रतिनिधि मांगीलाल, कोटवार रामदयाल",
      report_text: "दिनांक को मौके पर उपस्थित होकर खसरा क्र. 405/2 का सीमांकन जरीब से किया गया। अभिलेख अनुसार रकबा 1.012 हे. है, मौके पर आवेदक के कब्ज़े में 0.980 हे. भूमि पाई गई। दक्षिण दिशा में खसरा 405/1 के कृषक रघुवीर गुर्जर का टीन शेड लगभग 0.032 हे. पर बना है। रघुवीर गुर्जर सूचना के बाद भी उपस्थित नहीं हुए। पंचनामा तैयार कर उपस्थित व्यक्तियों के हस्ताक्षर लिए गए।",
      recommendation: "confirm",
    },
    events: [
      [36, "a", "submitted", null, "scrutiny", "लोक सेवा केंद्र से आवेदन प्राप्त"],
      [34, "p", "forward_scrutiny", "scrutiny", "notice", "दस्तावेज़ पूर्ण।"],
      [22, "p", "issue_notice", "notice", "field", "आवेदक व 2 सरहदी कृषकों को सूचना जारी।", "used"],
      [8, "p", "submit_report", "field", "decision", "स्थल सीमांकन पूर्ण, अतिक्रमण पाया गया। अनुशंसा: सीमांकन की पुष्टि।", "edited"],
      [1, "t", "return_field", "decision", "field", "जिस कृषक पर अतिक्रमण बताया गया है वह माप के समय उपस्थित नहीं था और उसे सूचना तामील होने का प्रमाण संलग्न नहीं है। पुनः सूचना देकर उसकी उपस्थिति में माप करें।"],
    ],
  },
  {
    no: "0352", name: "बाबूलाल सेन", father: "छोटेलाल सेन", mobile: "95890 33407",
    village: "तूमड़ा", khasra: "27/1", area: 0.728, category: "अन्य पिछड़ा वर्ग",
    reason: "पड़ोसी से मेड़ का विवाद",
    statement: "मेड़ कहाँ है यह पता नहीं चल रहा, पुराने पत्थर निकल गए हैं। नाप कराकर मुनारे लगवाने हैं।",
    fee: true, neighbours: [n("गणेशराम सेन", "27/2", "पूर्व"), n("सुखलाल मेहरा", "26", "उत्तर")],
    stage: "field", status: "pending", submitted: 42, dueIn: -4, visitIn: -3,
    events: [
      [42, "a", "submitted", null, "scrutiny", "लोक सेवा केंद्र से आवेदन प्राप्त"],
      [37, "p", "forward_scrutiny", "scrutiny", "notice", "दस्तावेज़ पूर्ण।"],
      [11, "p", "issue_notice", "notice", "field", "आवेदक व 2 सरहदी कृषकों को सूचना जारी।"],
    ],
  },
  {
    no: "0366", name: "सुरेश विश्वकर्मा", father: "रामप्रसाद विश्वकर्मा", mobile: "98270 14680",
    village: "खजूरी सड़क", khasra: "160/2", area: 1.619, category: "अन्य पिछड़ा वर्ग",
    reason: "अतिक्रमण की आशंका",
    statement: "मेरे खेत के उत्तर में रास्ते की तरफ पड़ोसी ने भूसे का कोठा बना लिया है। मुझे लगता है वह मेरी जमीन पर है।",
    fee: true, neighbours: [n("इमरत सिंह ठाकुर", "160/1", "उत्तर"), n("बद्रीप्रसाद साहू", "161", "पूर्व"), n("शासकीय रास्ता", "—", "पश्चिम")],
    stage: "decision", status: "pending", submitted: 32, dueIn: 6, visitIn: -4,
    field: {
      measured_area_ha: 1.602, encroachment: true,
      encroachment_detail: "उत्तर दिशा में खसरा 160/1 के कृषक इमरत सिंह ठाकुर का कच्चा कोठा लगभग 0.017 हे. भूमि पर बना पाया गया।",
      present: "आवेदक सुरेश विश्वकर्मा, इमरत सिंह ठाकुर, बद्रीप्रसाद साहू", witnesses: "कोटवार भागीरथ, पंच श्रीमती रेखा बाई",
      report_text: "नियत दिनांक को मौके पर आवेदक एवं दोनों सरहदी कृषकों की उपस्थिति में खसरा क्र. 160/2 का सीमांकन जरीब से, ग्राम के नक्शे एवं स्थायी चिन्ह (पश्चिम दिशा का शासकीय रास्ता) को आधार मानकर किया गया। अभिलेख अनुसार रकबा 1.619 हे. है, मौके पर आवेदक के कब्ज़े में 1.602 हे. पाया गया। उत्तर दिशा में खसरा 160/1 के कृषक इमरत सिंह ठाकुर का कच्चा कोठा लगभग 0.017 हे. भूमि पर बना है। इमरत सिंह ने माप से असहमति जताई पर पंचनामे पर हस्ताक्षर किए। चारों कोनों पर सीमा चिन्ह हेतु स्थान चिन्हित किए गए।",
      recommendation: "confirm",
    },
    events: [
      [32, "a", "submitted", null, "scrutiny", "लोक सेवा केंद्र से आवेदन प्राप्त"],
      [30, "p", "forward_scrutiny", "scrutiny", "notice", "दस्तावेज़ पूर्ण, अभिलेख से मिलान सही।"],
      [14, "p", "issue_notice", "notice", "field", "आवेदक व 2 सरहदी कृषकों को सूचना जारी।", "used"],
      [1, "p", "submit_report", "field", "decision", "स्थल सीमांकन पूर्ण, अतिक्रमण पाया गया। अनुशंसा: सीमांकन की पुष्टि।", "edited"],
    ],
  },
  {
    no: "0358", name: "लक्ष्मी बाई यादव", father: "पति रामगोपाल यादव", mobile: "96170 88253",
    village: "बकानिया", khasra: "9/1", area: 0.526, category: "अन्य पिछड़ा वर्ग",
    reason: "भूमि विक्रय से पूर्व",
    statement: "भूमि बेचनी है, क्रेता को सीमांकन की प्रति देनी है।",
    fee: true, neighbours: [n("रामगोपाल यादव", "9/2", "पूर्व"), n("घनश्याम दांगी", "8", "दक्षिण")],
    stage: "decision", status: "pending", submitted: 39, dueIn: -1, visitIn: -6,
    field: {
      measured_area_ha: 0.526, encroachment: false, encroachment_detail: "",
      present: "आवेदिका लक्ष्मी बाई, रामगोपाल यादव, घनश्याम दांगी", witnesses: "कोटवार नन्नूलाल",
      report_text: "नियत दिनांक को आवेदिका एवं दोनों सरहदी कृषकों की उपस्थिति में खसरा क्र. 9/1 का सीमांकन किया गया। अभिलेख अनुसार रकबा 0.526 हे. है और मौके पर भी 0.526 हे. पाया गया। कोई अतिक्रमण नहीं पाया गया। सभी पक्ष माप से सहमत रहे। पंचनामा तैयार कर हस्ताक्षर लिए गए।",
      recommendation: "confirm",
    },
    events: [
      [39, "a", "submitted", null, "scrutiny", "लोक सेवा केंद्र से आवेदन प्राप्त"],
      [35, "p", "forward_scrutiny", "scrutiny", "notice", "दस्तावेज़ पूर्ण।"],
      [16, "p", "issue_notice", "notice", "field", "आवेदिका व 2 सरहदी कृषकों को सूचना जारी।"],
      [5, "p", "submit_report", "field", "decision", "स्थल सीमांकन पूर्ण, कोई अतिक्रमण नहीं। अनुशंसा: सीमांकन की पुष्टि।", "used"],
    ],
  },
  {
    no: "0340", name: "नंदकिशोर मालवीय", father: "रामचरण मालवीय", mobile: "93010 45572",
    village: "फंदा कलां", khasra: "230", area: 1.416, category: "अन्य पिछड़ा वर्ग",
    reason: "पड़ोसी से मेड़ का विवाद", statement: "मेड़ विवाद के कारण सीमांकन आवश्यक है।",
    fee: true, neighbours: [n("भोजराज मालवीय", "231", "पूर्व")],
    stage: "closed", status: "approved", submitted: 31, dueIn: 7, visitIn: -12,
    field: {
      measured_area_ha: 1.416, encroachment: false, encroachment_detail: "",
      present: "आवेदक, भोजराज मालवीय", witnesses: "कोटवार",
      report_text: "आवेदक एवं सरहदी कृषक की उपस्थिति में सीमांकन किया गया। रकबा अभिलेख के अनुसार पाया गया, कोई अतिक्रमण नहीं। पंचनामा संलग्न।",
      recommendation: "confirm",
    },
    order: "पटवारी प्रतिवेदन एवं पंचनामा का अवलोकन किया। सीमांकन विधिवत सूचना के बाद सभी पक्षों की उपस्थिति में हुआ है। सीमांकन की पुष्टि की जाती है। आवेदक को प्रतिवेदन की प्रति दी जाए।",
    orderNo: "सीमां/2026/117",
    events: [
      [31, "a", "submitted", null, "scrutiny", "लोक सेवा केंद्र से आवेदन प्राप्त"],
      [29, "p", "forward_scrutiny", "scrutiny", "notice", "दस्तावेज़ पूर्ण।"],
      [20, "p", "issue_notice", "notice", "field", "सूचना जारी।", "used"],
      [11, "p", "submit_report", "field", "decision", "स्थल सीमांकन पूर्ण। अनुशंसा: पुष्टि।", "used"],
      [5, "t", "approve", "decision", "closed", "सीमांकन की पुष्टि की जाती है।", "edited"],
    ],
  },
  {
    no: "0333", name: "सावित्री बाई धाकड़", father: "पति मोहनलाल धाकड़", mobile: "99260 30118",
    village: "रातीबड़", khasra: "64/1", area: 0.89, category: "अन्य पिछड़ा वर्ग",
    reason: "बाड़ (फेंसिंग) लगाने से पूर्व", statement: "फेंसिंग से पहले सीमांकन कराना है।",
    fee: true, neighbours: [n("गोविंद धाकड़", "64/2", "उत्तर")],
    stage: "closed", status: "approved", submitted: 30, dueIn: 8, visitIn: -16,
    field: {
      measured_area_ha: 0.89, encroachment: false, encroachment_detail: "",
      present: "आवेदिका, गोविंद धाकड़", witnesses: "कोटवार",
      report_text: "आवेदिका एवं सरहदी कृषक की उपस्थिति में सीमांकन किया गया। रकबा अभिलेख के अनुसार, कोई अतिक्रमण नहीं। पंचनामा संलग्न।",
      recommendation: "confirm",
    },
    order: "प्रतिवेदन का अवलोकन किया, सीमांकन की पुष्टि की जाती है।",
    orderNo: "सीमां/2026/114",
    events: [
      [30, "a", "submitted", null, "scrutiny", "लोक सेवा केंद्र से आवेदन प्राप्त"],
      [29, "p", "forward_scrutiny", "scrutiny", "notice", "दस्तावेज़ पूर्ण।"],
      [24, "p", "issue_notice", "notice", "field", "सूचना जारी।"],
      [15, "p", "submit_report", "field", "decision", "स्थल सीमांकन पूर्ण। अनुशंसा: पुष्टि।", "edited"],
      [9, "t", "approve", "decision", "closed", "सीमांकन की पुष्टि की जाती है।", "used"],
    ],
  },
  {
    no: "0329", name: "राजेश तिवारी", father: "शंकरदयाल तिवारी", mobile: "94790 62203",
    village: "नीलबड़", khasra: "318/2", area: 1.1, category: "सामान्य",
    reason: "अतिक्रमण की आशंका", statement: "खसरा 318/2 मेरे पिता के नाम था, उनके बाद मेरा कब्ज़ा है। सीमांकन किया जाए।",
    fee: true, neighbours: [n("अशोक तिवारी", "318/1", "पश्चिम")],
    stage: "closed", status: "rejected", submitted: 28, dueIn: 10,
    order: "आवेदक का नाम खसरे में भूमिस्वामी के रूप में दर्ज नहीं है; भूमि स्व. शंकरदयाल के नाम है और नामांतरण नहीं हुआ है। धारा 129 के अंतर्गत आवेदन भूमिस्वामी द्वारा ही किया जा सकता है। आवेदन अस्वीकृत किया जाता है। आवेदक पहले फौती नामांतरण कराकर पुनः आवेदन कर सकते हैं।",
    events: [
      [28, "a", "submitted", null, "scrutiny", "लोक सेवा केंद्र से आवेदन प्राप्त"],
      [26, "p", "return_applicant", "scrutiny", "scrutiny", "खसरे में आपका नाम दर्ज नहीं है। नामांतरण आदेश की प्रति हो तो प्रस्तुत करें।", "edited"],
      [19, "p", "resubmit", "scrutiny", "scrutiny", "आवेदक ने बताया कि नामांतरण नहीं हुआ है; आवेदन यथावत आगे बढ़ाने का अनुरोध।"],
      [19, "p", "forward_scrutiny", "scrutiny", "notice", "दस्तावेज़ प्रस्तुत; भूमिस्वामी संबंधी आपत्ति तहसीलदार के निर्णय हेतु अंकित।"],
      [17, "p", "issue_notice", "notice", "field", "सूचना जारी।"],
      [14, "p", "submit_report", "field", "decision", "आवेदक अभिलेख में भूमिस्वामी नहीं। अनुशंसा: पुष्टि योग्य नहीं।"],
      [12, "t", "reject", "decision", "closed", "आवेदक भूमिस्वामी के रूप में दर्ज नहीं — आवेदन अस्वीकृत।", "edited"],
    ],
  },
  {
    no: "0321", name: "करण सिंह मीणा", father: "धन्नालाल मीणा", mobile: "98931 77460",
    village: "ईंटखेड़ी", khasra: "151", area: 3.035, category: "अन्य पिछड़ा वर्ग",
    reason: "पड़ोसी से मेड़ का विवाद", statement: "तीन तरफ के पड़ोसियों से सीमा को लेकर विवाद है।",
    fee: true, neighbours: [n("रामसिंह मीणा", "150", "उत्तर"), n("फूलसिंह मीणा", "152", "दक्षिण")],
    stage: "closed", status: "approved", submitted: 59, dueIn: -21, visitIn: -28,
    field: {
      measured_area_ha: 3.01, encroachment: true,
      encroachment_detail: "दक्षिण दिशा में लगभग 0.025 हे. पर पड़ोसी की बुवाई पाई गई।",
      present: "आवेदक, रामसिंह मीणा, फूलसिंह मीणा", witnesses: "कोटवार, सरपंच",
      report_text: "सभी पक्षों की उपस्थिति में सीमांकन किया गया। दक्षिण दिशा में लगभग 0.025 हे. पर पड़ोसी की बुवाई पाई गई। पंचनामा संलग्न।",
      recommendation: "confirm",
    },
    order: "सीमांकन की पुष्टि की जाती है। अतिक्रमण के संबंध में आवेदक धारा 250 के अंतर्गत पृथक आवेदन कर सकते हैं।",
    orderNo: "सीमां/2026/109",
    events: [
      [59, "a", "submitted", null, "scrutiny", "लोक सेवा केंद्र से आवेदन प्राप्त"],
      [52, "p", "forward_scrutiny", "scrutiny", "notice", "दस्तावेज़ पूर्ण।"],
      [38, "p", "issue_notice", "notice", "field", "सूचना जारी।"],
      [27, "p", "submit_report", "field", "decision", "स्थल सीमांकन पूर्ण। अनुशंसा: पुष्टि।"],
      [15, "t", "approve", "decision", "closed", "सीमांकन की पुष्टि की जाती है।"],
    ],
  },
];

export function buildSeed(now: Date) {
  const at = (daysAgo: number) => new Date(now.getTime() - daysAgo * DAY);
  const applications: Record<string, unknown>[] = [];
  const events: Record<string, unknown>[] = [];

  for (const c of CASES) {
    const id = `SMK-2026-${c.no}`;
    const noticeIssued = c.events.some((e) => e[2] === "issue_notice");
    const visitDate = c.visitIn === undefined ? null : ymdIST(at(-c.visitIn));
    const notice: NoticeData | null =
      noticeIssued && visitDate
        ? { visit_date: visitDate, visit_time: c.visitIn === 0 ? "11:30" : "11:00", text: noticeText(c, visitDate) }
        : null;
    const last = c.events[c.events.length - 1];
    const closed = c.stage === "closed";

    applications.push({
      id,
      applicant_name: c.name,
      father_name: c.father,
      mobile: c.mobile,
      village: c.village,
      halka: "23",
      khasra_no: c.khasra,
      area_ha: c.area,
      category: c.category,
      reason: c.reason,
      statement: c.statement,
      fee_paid: c.fee,
      challan_no: c.fee ? `CH${c.no}${c.submitted}7` : null,
      crop_standing: Boolean(c.crop),
      documents: docs(c.missing),
      neighbours: c.neighbours,
      stage: c.stage,
      status: c.status,
      rework: Boolean(c.rework),
      scrutiny: c.stage === "scrutiny" ? null : { docs_complete: true, fee_ok: true, record_match: true },
      notice,
      field: c.field ?? null,
      decision: c.order ? { order_text: c.order, order_no: c.orderNo ?? null } : null,
      submitted_at: at(c.submitted).toISOString(),
      due_at: at(-c.dueIn).toISOString(),
      updated_at: at(last[0]).toISOString(),
      closed_at: closed ? at(last[0]).toISOString() : null,
      version: 1,
    });

    c.events.forEach(([daysAgo, who, action, from, to, note, ai], i) => {
      events.push({
        application_id: id,
        // keep same-day events in order
        at: new Date(at(daysAgo).getTime() + i * 60_000).toISOString(),
        actor_name: who === "a" ? c.name : who === "p" ? PATWARI : TEHSILDAR,
        actor_role: who === "a" ? "applicant" : who === "p" ? "patwari" : "tehsildar",
        action,
        from_stage: from,
        to_stage: to,
        note,
        ai: ai ?? "none",
      });
    });
  }
  return { applications, events };
}
