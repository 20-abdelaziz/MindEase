import { normalise } from "./text";

// A plain, local check that runs before any reply in every language, with or without
// an AI service. It errs on the side of showing help. It is not a clinical assessment.
const PATTERNS: RegExp[] = [
  // English
  /\b(kill|killing|hurt|hurting|harm|harming|cut|cutting) (myself|my self)\b/, /\bsuicid/, /\b(end|ending|take|taking) my (own )?life\b/,
  /\b(want|wanna|going|wish|ready|plan|planning) (to|i could|i would|i was) (die|dead|end it|disappear forever)\b/, /\bi wanna die\b/, /\bwish i (was|were) dead\b/,
  /\bbetter off (dead|without me)\b/, /\b(no|not any) reason to (live|go on living)\b/, /\b(don't|dont|do not) want to (live|be alive|exist|wake up)( anymore)?\b/, /\boverdos/, /\b(goodbye|suicide) (letter|note)\b/,
  // Arabic, standard and Egyptian, Levantine, Gulf and Maghrebi forms (already normalised)
  /انتحر|انتحار|هنتحر|نتحر/, /(اقتل|هقتل|بقتل|اموت|هموت|اؤذي|اذي|ااذي|هاذي|بااذي|اجرح|بجرح|اضر) (نفسي|روحي|حالي|راسي)/,
  /(انهي|هنهي|اخلص من|هخلص من) (حياتي|عمري)/, /(عايز|عايزه|عاوز|عاوزه|نفسي|اريد|بدي|ابي|ابغي|ودي|حابب|بغيت|اتمني|ياريت|اتمني ان) (ان )?(اموت|نموت|موت|الموت|اني اموت)/,
  /(مش عايز|مش عايزه|مش عاوز|لا اريد|ما بدي|ما ابي|ما ابغي|ماعادش عايز|لا ارغب في) (ان )?(اعيش|الحياه|اصحي|اكمل حياتي)/, /ليتني (مت|ميت)|ياريتني (مت|ميت)/, /(الحياه|حياتي) (ملهاش|مالهاش|بلا|ليس لها) (معني|لازمه)/,
  /(بجرح|بعور|بقطع|بشرط|جرحت|شرطت) (ايدي|دراعي|جسمي|رجلي|معصمي)/, /(رساله|جواب) (وداع|انتحار)/, /(احسن|افضل|ارتاحوا|هيرتاحوا|مرتاحين) (من غيري|بدوني|من دوني)/,
  /(انام|نمت|نايم) (و)?(مصحاش|ماصحاش|مقومش|ماقومش|لا استيقظ|ما اصحي)/, /(سبب|معني|لازمه) (يخليني |اني |ان )?(اعيش|اكمل في الدنيا|اكمل حياتي|افضل عايش)/, /(بيهددني|هددني|بيضربني|ضربني|بتضربني|بيعتدي عليا|اتحرش بيا|بيتحرش بيا)/,
  // French
  /\bme (suicider|tuer|faire du mal|blesser|mutiler|scarifier)\b/, /\bsuicid/, /\b(envie|veux|voudrais|prefere|prefererais) (de |d'en )?(mourir|finir avec la vie|disparaitre pour toujours)\b/, /\ben finir\b(?! avec (?!(la|ma) vie))/, /\bmettre fin a mes jours\b/, /\blettre d.?adieu\b/, /\bmieux sans moi\b/, /\b(ne |n')?(veux|ai) (plus|pas) (envie de )?vivre\b/,
  // Spanish
  /\bmejor sin mi\b/, /\bcarta de despedida\b/, /\b(suicidar|matar|hacer|lastimar|cortar)me( dano)?\b/, /\bme (quiero|voy a) (morir|matar|suicidar)\b/, /\b(quiero|quisiera|prefiero|ganas de) (morir|morirme|estar muert[oa])\b/, /\b(quitarme|acabar con mi|terminar con mi) (la )?vida\b/, /\bno (quiero|tengo ganas de) (vivir|seguir viviendo|despertar)\b/,
];
const HARMLESS = [/\bhacerme (?!dano)/g, /\b(dying|die) (of|from) (laughter|laughing)\b/g, /هموت من الضحك|موت من الضحك/g];

const MEDICINE = /\b(medication|medicine|meds|antidepressants?|pills?|dose|dosage|prozac|zoloft|xanax|lithium|medicaments?|antidepresseurs?|traitement|comprimes?|medicacion|medicamentos?|antidepresivos?|pastillas?|dosis)\b|دوا|ادويه|دواء|علاج|حبوب|جرعه|مضاد|برشام/;
/** Medicines are for a doctor. A small model can forget to say so; the site then adds it. */
export const mentionsMedicine = (text: string) => MEDICINE.test(normalise(text));
export const namesDoctor = (text: string) => /\b(doctor|pharmacist|medecin|pharmacien|psychiatre|medic[oa]|farmaceutic[oa]|psiquiatra)\b|دكتور|طبيب/.test(normalise(text));

export function needsUrgentSupport(text: string): boolean {
  let t = normalise(text);
  for (const h of HARMLESS) t = t.replace(h, " ");
  return PATTERNS.some((p) => p.test(t));
}
