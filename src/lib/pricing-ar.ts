const initial: Record<string, string> = {
  "Input exceeds the numeric precision supported by this fitted model.":
    "تجاوزت إحدى القيم الدقة العددية التي يدعمها النموذج.",
  "Category was unseen in training.": "لم تظهر هذه الفئة في بيانات التدريب.",
  "Current buyer activity is unavailable.":
    "لا تتوفر قراءة لنشاط المشترين حاليًا.",
  "The provider observed zero active buyers.":
    "لم يُسجَّل أي مشترٍ نشط في المحافظة خلال آخر خمس دقائق.",
  "Activity snapshot was stale.": "تقادم آخر قياس لنشاط المشترين.",
  "Merchant history is unavailable.": "لا يتوفر سجل سابق للمتجر.",
  "Similar-product history is unavailable.": "لا يتوفر سجل سابق لمنتج مشابه.",
  "Buyer purchase history is unavailable.":
    "لا تتوفر بيانات كافية عن مشتريات المشترين النشطين.",
  "No permissioned distance aggregate was available.":
    "لا يتوفر متوسط للمسافة محسوب من مواقع مأذون بها.",
  "Insufficient category, merchant and activity evidence for this listing.":
    "بيانات الفئة والمتجر والنشاط لا تكفي لتسعير هذا العرض.",
  "No unique supported trade-off on the evaluated frontier.":
    "لم تتفرد نقطة واحدة بأفضل موازنة بين البدائل المدروسة.",
  "One price dominates all evaluated alternatives.":
    "تفوّق سعر واحد على كل البدائل المدروسة في أحد الهدفين على الأقل دون تراجع في الآخر.",
  "Selected the point minimizing the worse value and inventory shortfall.":
    "اختير السعر الذي يقلّل أكبر الفجوتين، فقدان القيمة المتوقعة أو تراجع التصريف الممكن نسبةً إلى المخزون.",
  "Selected the unique interior knee of the value and sell-through frontier.":
    "اختيرت نقطة التحول الداخلية الوحيدة بين القيمة ونسبة التصريف.",
  "Expectations use the model fitted on synthetic merchant-confirmed units.":
    "تستند التوقعات إلى نموذج تدرّب على بيانات اصطناعية للوحدات التي أكّدها التجار.",
};
const range: Record<string, string> = {
  original: "السعر الأصلي",
  quantity: "الكمية",
  selling_seconds: "وقت البيع المتبقي",
};
export function explain(message: string) {
  if (Object.hasOwn(initial, message)) return initial[message];
  const outside = message.match(
    /^(quantity|original|selling_seconds) lies outside the training range\.$/,
  );
  if (outside)
    return "القيمة خارج نطاق التدريب لحقل " + range[outside[1]] + ".";
  const n = message.match(/\d+(?:\.\d+)?/g) ?? [];
  if (message.startsWith("Compared with peak expected value") && n.length === 3)
    return `مقارنةً بسعر ${n[0]} فلسًا الذي يحقق أعلى قيمة متوقعة، يزيد هذا الاختيار الكمية المتوقعة ${n[1]} وحدة وتقل القيمة المتوقعة ${n[2]} فلسًا.`;
  if (message.startsWith("Average concession per additional") && n.length === 1)
    return `متوسط التنازل عن القيمة مقابل كل وحدة إضافية متوقعة مقارنة بذلك البديل هو ${n[0]} فلسًا.`;
  if (message.startsWith("Moving to the next lower") && n.length === 2)
    return `الانتقال إلى السعر الأدنى التالي ضمن البدائل الكفؤة، وهو ${n[0]} فلسًا، يخفض القيمة المتوقعة بمقدار ${n[1]} فلسًا لكل وحدة إضافية متوقعة.`;
  if (message.startsWith("At the original price") && n.length === 1)
    return `عند السعر الأصلي يُتوقع تأكيد ${n[0]} وحدة.`;
  return "تعذّر تعريب هذا التفسير.";
}
