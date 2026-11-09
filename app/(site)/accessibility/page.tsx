import type { Metadata } from "next";
import { LegalPage, LegalSection, LegalList } from "@/components/LegalPage";
import { BUSINESS } from "@/lib/legal";

export const metadata: Metadata = { title: "הצהרת נגישות | MeetApps" };

export default function AccessibilityPage() {
  return (
    <LegalPage title="הצהרת נגישות">
      <p>
        {BUSINESS.ownerName} רואה חשיבות רבה במתן שירות שוויוני ונגיש לכלל הלקוחות, לרבות אנשים עם מוגבלות, ופועלת לשפר את
        נגישות האתר {BUSINESS.siteName} בהתאם לחוק שוויון זכויות לאנשים עם מוגבלות, התשנ&quot;ח-1998, ולתקנות שהותקנו
        מכוחו, ושואפת לעמוד בתקן הישראלי ת&quot;י 5568 (WCAG 2.0 ברמה AA).
      </p>

      <LegalSection title="מה נעשה באתר">
        <LegalList
          items={[
            "האתר נבנה בשפה העברית עם כיוון קריאה מימין לשמאל.",
            "תפריט נגישות (הכפתור הכחול בפינת המסך): הגדלת טקסט, ניגודיות גבוהה, הדגשת קישורים ועצירת אנימציות.",
            "קישור \"דלגי לתוכן הראשי\" לניווט מהיר במקלדת, וסימון ברור של האלמנט הפעיל בעת ניווט במקלדת.",
            "תיוג לקוראי מסך בכפתורי הניווט, בשדות הטפסים ובלוח הזמנים השבועי.",
            "ניגודיות צבעים בהתאם לדרישות התקן לטקסט רגיל (נבדק בבדיקה אוטומטית).",
            "האתר מותאם לתצוגה במחשב, בטאבלט ובטלפון נייד, וניתן להגדיל את הטקסט באמצעות הדפדפן.",
          ]}
        />
      </LegalSection>

      <LegalSection title="חשוב לדעת">
        <p>
          אנו ממשיכים לשפר את הנגישות באתר, ועם זאת ייתכן שחלקים מסוימים בו עדיין אינם נגישים באופן מלא. אם נתקלת בקושי
          בשימוש באתר, נשמח לעזור לך להשלים את ההרשמה בדרך חלופית — בטלפון או בהודעה.
        </p>
      </LegalSection>

      <LegalSection title="פניות בנושא נגישות">
        <p>
          רכזת הנגישות: {BUSINESS.ownerName}.<br />
          טלפון: <span className="ltr-field inline-block">{BUSINESS.phone}</span>
          <br />
          דוא&quot;ל: <span className="ltr-field inline-block">{BUSINESS.email}</span>
        </p>
        <p>
          בפנייה נא לציין את תיאור הבעיה, את כתובת העמוד שבו נתקלת בקושי ואת אמצעי הגישה שבו השתמשת (דפדפן, מערכת הפעלה
          וטכנולוגיה מסייעת, אם יש), כדי שנוכל לטפל בהקדם.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
