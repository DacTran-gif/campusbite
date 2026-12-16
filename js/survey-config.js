// CampusBite — where survey answers are sent.
// This is the only file the group needs to edit. Step-by-step guide: docs/SURVEY_SETUP.md
//
// formAction: your Google Form's link, ending in /formResponse
//   e.g. "https://docs.google.com/forms/d/e/1FAIpQLS.../formResponse"
// fields: the "entry.NNNNNNN" id of each question in your form.
//
// While formAction is empty, nothing is sent anywhere: students still see the
// thank-you screen, so the site can be tested safely before the form exists.

const SURVEY_CONFIG = {
  formAction: "",
  fields: {
    lang: "",        // Language
    classTime: "",   // Class time
    items: "",       // Items
    total: "",       // Total (NT$)
    slot: "",        // Pickup time
    spare: "",       // Minutes to spare
    payment: "",     // Payment in demo
    likely: "",      // Q1 How likely to use (1-5)
    fee: "",         // Q2 Fee willing to pay
    usualPay: "",    // Q3 Usual payment at 7-Eleven
    frequency: "",   // Q4 Lunch between classes per week
    comment: "",     // Q5 Comment
  },
};

if (typeof module !== "undefined") {
  module.exports = { SURVEY_CONFIG };
}
