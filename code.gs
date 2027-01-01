// 表示するカレンダー。家族の共有カレンダーなどはIDを追加する
// 追加したい共有カレンダーの「︙」→「設定と共有」
// var CALENDAR_IDS = [
//   'primary',
//   'xxxx@group.calendar.google.com'
// ];
// 定期イベントのカレンダーIDはここには含めない

var CALENDAR_IDS = ['primary'
];
var TZ = 'Asia/Tokyo';

function doGet() {
  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle('ダッシュボード')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function getSchedule() {
  var now = new Date();
  var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  var calendars = CALENDAR_IDS.map(function (id) {
    var cal = id === 'primary' ? CalendarApp.getDefaultCalendar() : CalendarApp.getCalendarById(id);
    if (!cal) throw new Error('カレンダーが見つかりません: ' + id);
    return cal;
  });

  var days = {};
  for (var i = 0; i < 8; i++) {
    var start = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    var end = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i + 1);
    var list = [];
    calendars.forEach(function (cal) {
      cal.getEvents(start, end).forEach(function (ev) {
        var allDay = ev.isAllDayEvent();
        var s = allDay ? ev.getAllDayStartDate() : ev.getStartTime();
        var e = allDay ? ev.getAllDayEndDate() : ev.getEndTime();
        var time = '終日';
        if (!allDay) time = s < start ? '継続' : Utilities.formatDate(s, TZ, 'HH:mm');
        list.push({
          time: time,
          title: ev.getTitle() || '(件名なし)',
          sort: allDay ? 0 : s.getTime(),
          end: e.getTime()
        });
      });
    });
    list.sort(function (a, b) { return a.sort - b.sort; });
    days[Utilities.formatDate(start, TZ, 'yyyy-MM-dd')] = list;
  }
  return days;
}

// ===== 左右の入れ替え状態を保存・取得 =====
function getFlip() {
  return PropertiesService.getScriptProperties().getProperty('flip') === '1';
}

function setFlip(flip) {
  PropertiesService.getScriptProperties().setProperty('flip', flip ? '1' : '0');
  return !!flip;
}

// ===== 定期イベント(ゴミの日など) =====
var ROUTINE_CALENDAR_NAME = '定期イベント';

function getRoutine() {
  var cal = CalendarApp.getCalendarsByName(ROUTINE_CALENDAR_NAME)[0];
  if (!cal) return null;
  var now = new Date();
  var days = {};
  // 通信できないまま日付が変わっても表示できるよう、3日分を返す
  for (var i = 0; i < 3; i++) {
    var day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    days[Utilities.formatDate(day, TZ, 'yyyy-MM-dd')] =
      cal.getEventsForDay(day).map(function (ev) { return ev.getTitle(); });
  }
  return days;
}


// ===== 祝日 =====
var HOLIDAY_CALENDAR_ID = 'ja.japanese#holiday@group.v.calendar.google.com';

function getHolidays() {
  var cal = CalendarApp.getCalendarById(HOLIDAY_CALENDAR_ID);
  if (!cal) return null;
  var now = new Date();
  var days = {};
  for (var i = 0; i < 3; i++) {
    var day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    days[Utilities.formatDate(day, TZ, 'yyyy-MM-dd')] = cal.getEventsForDay(day).map(function (ev) {
      return { title: ev.getTitle(), official: ev.getDescription() === '祝日' };
    });
  }
  return days;
}