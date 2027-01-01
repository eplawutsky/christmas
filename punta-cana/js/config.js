/* Trip settings. Change firstDay and days to reuse this for another trip. */
window.PC_CONFIG = {
  title: "Punta Cana Games",
  firstDay: "2027-01-01",  // games "day 1"
  days: 4,                 // last day is January 4
  utcOffset: -4,           // Dominican time, all year
  newDayHour: 5,           // a new day starts at 5 am, so late nights count as the same day
  // The same Google Sheet script as the Christmas games. Names here start with "pc~" so the two never mix.
  scoresUrl: "https://script.google.com/macros/s/AKfycbwsIToHgTeSANNVWSSjPANpk1hegNuM1-_QOGrUMps01XhhEZm0rikNCzDWJveGDeecmg/exec"
};
