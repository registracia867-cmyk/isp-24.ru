'use strict';

/**
 * Ключи хранилищ LocalStorage и SessionStorage портала СДО ЖГМК
 */
const STORAGE_KEYS = {
  USERS: 'zhgmk_do_users_v1',
  SESSION: 'zhgmk_do_session_v1',
  REQUESTS: 'zhgmk_do_requests_v1',
  GROUP: 'zhgmk_do_group_v1',
  WEEK: 'zhgmk_do_week_v1',
  SUBGROUP: 'zhgmk_do_subgroup_v1',
  THEME: 'zhgmk_do_theme_v1'
};

/**
 * Резервная копия schedule.json на случай запуска файла напрямую (file://) без HTTP-сервера
 */
const FALLBACK_SCHEDULE_DATA = {
  "meta": {
    "institution": "ОБПОУ «Железногорский горно-металлургический колледж»",
    "approvedBy": "Зам. директора по УПР Ю.А. Таничева",
    "commissionChair": "К.С. Бородина"
  },
  "groups": {
    "ИСП-24": {
      "type": "practice_weeks",
      "weeks": [
        {
          "id": "w1",
          "label": "1 декабря – 5 декабря 2026 г.",
          "dates": {
            "Пн": "30.11.26",
            "Вт": "01.12.26",
            "Ср": "02.12.26",
            "Чт": "03.12.26",
            "Пт": "04.12.26",
            "Сб": "05.12.26"
          },
          "days": {
            "Пн": [],
            "Вт": [
              {
                "subgroup": "I",
                "number": 1,
                "time": "08:30 - 10:00",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              },
              {
                "subgroup": "I",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              },
              {
                "subgroup": "I",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              },
              {
                "subgroup": "I",
                "number": 4,
                "time": "14:00 - 15:30",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              },
              {
                "subgroup": "II",
                "number": 1,
                "time": "08:30 - 10:00",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              },
              {
                "subgroup": "II",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              },
              {
                "subgroup": "II",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              }
            ],
            "Ср": [
              {
                "subgroup": "I",
                "number": 1,
                "time": "08:30 - 10:00",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              },
              {
                "subgroup": "I",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              },
              {
                "subgroup": "I",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              },
              {
                "subgroup": "II",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              },
              {
                "subgroup": "II",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              },
              {
                "subgroup": "II",
                "number": 4,
                "time": "14:00 - 15:30",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              }
            ],
            "Чт": [
              {
                "subgroup": "I",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              },
              {
                "subgroup": "I",
                "number": 4,
                "time": "14:00 - 15:30",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              },
              {
                "subgroup": "I",
                "number": 5,
                "time": "15:40 - 17:10",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              },
              {
                "subgroup": "II",
                "number": 1,
                "time": "08:30 - 10:00",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              },
              {
                "subgroup": "II",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              },
              {
                "subgroup": "II",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              }
            ],
            "Пт": [
              {
                "subgroup": "I",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              },
              {
                "subgroup": "I",
                "number": 4,
                "time": "14:00 - 15:30",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              },
              {
                "subgroup": "II",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              },
              {
                "subgroup": "II",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              },
              {
                "subgroup": "II",
                "number": 4,
                "time": "14:00 - 15:30",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              }
            ],
            "Сб": [
              {
                "subgroup": "I",
                "number": 1,
                "time": "08:30 - 10:00",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              },
              {
                "subgroup": "I",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              },
              {
                "subgroup": "I",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              },
              {
                "subgroup": "II",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              },
              {
                "subgroup": "II",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              },
              {
                "subgroup": "II",
                "number": 4,
                "time": "14:00 - 15:30",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              }
            ]
          }
        },
        {
          "id": "w2",
          "label": "7 декабря – 12 декабря 2026 г.",
          "dates": {
            "Пн": "07.12.26",
            "Вт": "08.12.26",
            "Ср": "09.12.26",
            "Чт": "10.12.26",
            "Пт": "11.12.26",
            "Сб": "12.12.26"
          },
          "days": {
            "Пн": [
              {
                "subgroup": "I",
                "number": 1,
                "time": "08:30 - 10:00",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              },
              {
                "subgroup": "I",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              },
              {
                "subgroup": "I",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              },
              {
                "subgroup": "II",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              },
              {
                "subgroup": "II",
                "number": 4,
                "time": "14:00 - 15:30",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              }
            ],
            "Вт": [
              {
                "subgroup": "I",
                "number": 1,
                "time": "08:30 - 10:00",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              },
              {
                "subgroup": "I",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              },
              {
                "subgroup": "I",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              },
              {
                "subgroup": "II",
                "number": 1,
                "time": "08:30 - 10:00",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              },
              {
                "subgroup": "II",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              },
              {
                "subgroup": "II",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              },
              {
                "subgroup": "II",
                "number": 4,
                "time": "14:00 - 15:30",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              }
            ],
            "Ср": [
              {
                "subgroup": "I",
                "number": 1,
                "time": "08:30 - 10:00",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              },
              {
                "subgroup": "I",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              },
              {
                "subgroup": "I",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              },
              {
                "subgroup": "II",
                "number": 1,
                "time": "08:30 - 10:00",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              },
              {
                "subgroup": "II",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              },
              {
                "subgroup": "II",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              },
              {
                "subgroup": "II",
                "number": 4,
                "time": "14:00 - 15:30",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              }
            ],
            "Чт": [
              {
                "subgroup": "I",
                "number": 1,
                "time": "08:30 - 10:00",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              },
              {
                "subgroup": "I",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              },
              {
                "subgroup": "I",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              },
              {
                "subgroup": "II",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              },
              {
                "subgroup": "II",
                "number": 4,
                "time": "14:00 - 15:30",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              },
              {
                "subgroup": "II",
                "number": 5,
                "time": "15:40 - 17:10",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              }
            ],
            "Пт": [
              {
                "subgroup": "I",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              },
              {
                "subgroup": "I",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              },
              {
                "subgroup": "I",
                "number": 4,
                "time": "14:00 - 15:30",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              },
              {
                "subgroup": "II",
                "number": 4,
                "time": "14:00 - 15:30",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              },
              {
                "subgroup": "II",
                "number": 5,
                "time": "15:40 - 17:10",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              }
            ],
            "Сб": [
              {
                "subgroup": "I",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              },
              {
                "subgroup": "I",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              },
              {
                "subgroup": "I",
                "number": 4,
                "time": "14:00 - 15:30",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              },
              {
                "subgroup": "II",
                "number": 1,
                "time": "08:30 - 10:00",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              },
              {
                "subgroup": "II",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              },
              {
                "subgroup": "II",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              }
            ]
          }
        },
        {
          "id": "w3",
          "label": "14 декабря – 19 декабря 2026 г.",
          "dates": {
            "Пн": "14.12.26",
            "Вт": "15.12.26",
            "Ср": "16.12.26",
            "Чт": "17.12.26",
            "Пт": "18.12.26",
            "Сб": "19.12.26"
          },
          "days": {
            "Пн": [
              {
                "subgroup": "I",
                "number": 1,
                "time": "08:30 - 10:00",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              },
              {
                "subgroup": "I",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              },
              {
                "subgroup": "I",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              },
              {
                "subgroup": "II",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              },
              {
                "subgroup": "II",
                "number": 4,
                "time": "14:00 - 15:30",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              }
            ],
            "Вт": [
              {
                "subgroup": "I",
                "number": 1,
                "time": "08:30 - 10:00",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              },
              {
                "subgroup": "I",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              },
              {
                "subgroup": "I",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              },
              {
                "subgroup": "II",
                "number": 1,
                "time": "08:30 - 10:00",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              },
              {
                "subgroup": "II",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              },
              {
                "subgroup": "II",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              },
              {
                "subgroup": "II",
                "number": 4,
                "time": "14:00 - 15:30",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              }
            ],
            "Ср": [
              {
                "subgroup": "I",
                "number": 1,
                "time": "08:30 - 10:00",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              },
              {
                "subgroup": "I",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              },
              {
                "subgroup": "I",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              },
              {
                "subgroup": "II",
                "number": 1,
                "time": "08:30 - 10:00",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              },
              {
                "subgroup": "II",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              },
              {
                "subgroup": "II",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              }
            ],
            "Чт": [
              {
                "subgroup": "I",
                "number": 1,
                "time": "08:30 - 10:00",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              },
              {
                "subgroup": "I",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              },
              {
                "subgroup": "I",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              },
              {
                "subgroup": "II",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              },
              {
                "subgroup": "II",
                "number": 4,
                "time": "14:00 - 15:30",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              },
              {
                "subgroup": "II",
                "number": 5,
                "time": "15:40 - 17:10",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              }
            ],
            "Пт": [
              {
                "subgroup": "I",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              },
              {
                "subgroup": "I",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              },
              {
                "subgroup": "I",
                "number": 4,
                "time": "14:00 - 15:30",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              },
              {
                "subgroup": "II",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              },
              {
                "subgroup": "II",
                "number": 4,
                "time": "14:00 - 15:30",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              }
            ],
            "Сб": [
              {
                "subgroup": "I",
                "number": 1,
                "time": "08:30 - 10:00",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              },
              {
                "subgroup": "I",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              },
              {
                "subgroup": "I",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              },
              {
                "subgroup": "II",
                "number": 1,
                "time": "08:30 - 10:00",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              },
              {
                "subgroup": "II",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              },
              {
                "subgroup": "II",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              },
              {
                "subgroup": "II",
                "number": 4,
                "time": "14:00 - 15:30",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              }
            ]
          }
        },
        {
          "id": "w4",
          "label": "21 декабря – 26 декабря 2026 г.",
          "dates": {
            "Пн": "21.12.26",
            "Вт": "22.12.26",
            "Ср": "23.12.26",
            "Чт": "24.12.26",
            "Пт": "25.12.26",
            "Сб": "26.12.26"
          },
          "days": {
            "Пн": [
              {
                "subgroup": "I",
                "number": 1,
                "time": "08:30 - 10:00",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              },
              {
                "subgroup": "I",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              },
              {
                "subgroup": "I",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              },
              {
                "subgroup": "II",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              },
              {
                "subgroup": "II",
                "number": 4,
                "time": "14:00 - 15:30",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              }
            ],
            "Вт": [
              {
                "subgroup": "I",
                "number": 1,
                "time": "08:30 - 10:00",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              },
              {
                "subgroup": "I",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              },
              {
                "subgroup": "I",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              },
              {
                "subgroup": "II",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              },
              {
                "subgroup": "II",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              },
              {
                "subgroup": "II",
                "number": 4,
                "time": "14:00 - 15:30",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              }
            ],
            "Ср": [
              {
                "subgroup": "I",
                "number": 1,
                "time": "08:30 - 10:00",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              },
              {
                "subgroup": "I",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              },
              {
                "subgroup": "I",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              },
              {
                "subgroup": "II",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              },
              {
                "subgroup": "II",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              },
              {
                "subgroup": "II",
                "number": 4,
                "time": "14:00 - 15:30",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              }
            ],
            "Чт": [
              {
                "subgroup": "I",
                "number": 1,
                "time": "08:30 - 10:00",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              },
              {
                "subgroup": "I",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              },
              {
                "subgroup": "II",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              },
              {
                "subgroup": "II",
                "number": 4,
                "time": "14:00 - 15:30",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              },
              {
                "subgroup": "II",
                "number": 5,
                "time": "15:40 - 17:10",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              }
            ],
            "Пт": [
              {
                "subgroup": "I",
                "number": 1,
                "time": "08:30 - 10:00",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              },
              {
                "subgroup": "I",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              },
              {
                "subgroup": "I",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              },
              {
                "subgroup": "I",
                "number": 4,
                "time": "14:00 - 15:30",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              },
              {
                "subgroup": "II",
                "number": 1,
                "time": "08:30 - 10:00",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              },
              {
                "subgroup": "II",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              },
              {
                "subgroup": "II",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              }
            ],
            "Сб": [
              {
                "subgroup": "I",
                "number": 1,
                "time": "08:30 - 10:00",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              },
              {
                "subgroup": "I",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Хохлова Е.Е.",
                "room": "ауд. 562"
              },
              {
                "subgroup": "I",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Емельянов В.И.",
                "room": "ауд. 540"
              },
              {
                "subgroup": "II",
                "number": 1,
                "time": "08:30 - 10:00",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              },
              {
                "subgroup": "II",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              },
              {
                "subgroup": "II",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              },
              {
                "subgroup": "II",
                "number": 4,
                "time": "14:00 - 15:30",
                "subject": "Учебная практика",
                "teacher": "Янина Е.В.",
                "room": "ауд. 516"
              }
            ]
          }
        },
        {
          "id": "w5",
          "label": "28 декабря 2026 г.",
          "dates": {
            "Пн": "28.12.26",
            "Вт": "29.12.26",
            "Ср": "30.12.26",
            "Чт": "31.12.26",
            "Пт": "—",
            "Сб": "—"
          },
          "days": {
            "Пн": [
              {
                "subgroup": "I",
                "number": 1,
                "time": "08:30 - 10:00",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              },
              {
                "subgroup": "I",
                "number": 2,
                "time": "10:15 - 11:45",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              },
              {
                "subgroup": "I",
                "number": 3,
                "time": "12:15 - 13:45",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              },
              {
                "subgroup": "II",
                "number": 4,
                "time": "14:00 - 15:30",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              },
              {
                "subgroup": "II",
                "number": 5,
                "time": "15:40 - 17:10",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              },
              {
                "subgroup": "II",
                "number": 6,
                "time": "17:20 - 18:50",
                "subject": "Учебная практика",
                "teacher": "Бородина К.С.",
                "room": "ауд. 501"
              }
            ],
            "Вт": [],
            "Ср": [],
            "Чт": [],
            "Пт": [],
            "Сб": []
          }
        }
      ]
    },
    "ИСП-23": {
      "type": "standard",
      "days": {
        "Пн": [
          {
            "subgroup": "Общая",
            "number": 1,
            "time": "08:30 - 10:00",
            "subject": "Проектирование и разработка веб-приложений",
            "teacher": "Соколов Д.В.",
            "room": "лаб. 306"
          },
          {
            "subgroup": "Общая",
            "number": 2,
            "time": "10:15 - 11:45",
            "subject": "Администрирование баз данных",
            "teacher": "Ковалёва Н.А.",
            "room": "лаб. 304"
          },
          {
            "subgroup": "Общая",
            "number": 3,
            "time": "12:15 - 13:45",
            "subject": "Управление проектами",
            "teacher": "Орлова М.В.",
            "room": "ауд. 212"
          }
        ],
        "Вт": [
          {
            "subgroup": "Общая",
            "number": 1,
            "time": "08:30 - 10:00",
            "subject": "Тестирование информационных систем",
            "teacher": "Лебедев И.О.",
            "room": "лаб. 302"
          },
          {
            "subgroup": "Общая",
            "number": 2,
            "time": "10:15 - 11:45",
            "subject": "Мобильная разработка",
            "teacher": "Соколов Д.В.",
            "room": "лаб. 306"
          }
        ],
        "Ср": [
          {
            "subgroup": "Общая",
            "number": 1,
            "time": "08:30 - 10:00",
            "subject": "Администрирование баз данных",
            "teacher": "Ковалёва Н.А.",
            "room": "лаб. 304"
          },
          {
            "subgroup": "Общая",
            "number": 2,
            "time": "10:15 - 11:45",
            "subject": "Физическая культура",
            "teacher": "Волков А.С.",
            "room": "спортзал"
          }
        ],
        "Чт": [
          {
            "subgroup": "Общая",
            "number": 2,
            "time": "10:15 - 11:45",
            "subject": "Информационная безопасность",
            "teacher": "Лебедев И.О.",
            "room": "лаб. 302"
          },
          {
            "subgroup": "Общая",
            "number": 3,
            "time": "12:15 - 13:45",
            "subject": "Подготовка к дипломному проектированию",
            "teacher": "Ковалёва Н.А.",
            "room": "лаб. 304"
          }
        ],
        "Пт": [
          {
            "subgroup": "Общая",
            "number": 1,
            "time": "08:30 - 10:00",
            "subject": "Проектирование и разработка веб-приложений",
            "teacher": "Соколов Д.В.",
            "room": "лаб. 306"
          },
          {
            "subgroup": "Общая",
            "number": 2,
            "time": "10:15 - 11:45",
            "subject": "Экономика отрасли",
            "teacher": "Орлова М.В.",
            "room": "ауд. 212"
          }
        ],
        "Сб": [
          {
            "subgroup": "Общая",
            "number": 1,
            "time": "08:30 - 10:00",
            "subject": "Консультация по курсовому проекту",
            "teacher": "Ковалёва Н.А.",
            "room": "лаб. 304"
          }
        ]
      }
    },
    "МД-24": {
      "type": "standard",
      "days": {
        "Пн": [
          {
            "subgroup": "Общая",
            "number": 1,
            "time": "08:30 - 10:00",
            "subject": "Геодезия и маркшейдерия",
            "teacher": "Руднев В.П.",
            "room": "ауд. 108"
          },
          {
            "subgroup": "Общая",
            "number": 2,
            "time": "10:15 - 11:45",
            "subject": "Основы горного дела",
            "teacher": "Карпов С.Г.",
            "room": "ауд. 110"
          }
        ],
        "Вт": [
          {
            "subgroup": "Общая",
            "number": 1,
            "time": "08:30 - 10:00",
            "subject": "Геология и минералогия",
            "teacher": "Карпов С.Г.",
            "room": "лаб. 105"
          },
          {
            "subgroup": "Общая",
            "number": 2,
            "time": "10:15 - 11:45",
            "subject": "Высшая математика",
            "teacher": "Зайцева О.В.",
            "room": "ауд. 204"
          }
        ],
        "Ср": [
          {
            "subgroup": "Общая",
            "number": 1,
            "time": "08:30 - 10:00",
            "subject": "Маркшейдерские приборы и инструменты",
            "teacher": "Руднев В.П.",
            "room": "лаб. 108"
          }
        ],
        "Чт": [
          {
            "subgroup": "Общая",
            "number": 2,
            "time": "10:15 - 11:45",
            "subject": "Цифровое моделирование месторождений",
            "teacher": "Руднев В.П.",
            "room": "лаб. 301"
          }
        ],
        "Пт": [
          {
            "subgroup": "Общая",
            "number": 1,
            "time": "08:30 - 10:00",
            "subject": "Охрана труда на горных предприятиях",
            "teacher": "Тарасов М.А.",
            "room": "ауд. 112"
          }
        ],
        "Сб": [
          {
            "subgroup": "Общая",
            "number": 1,
            "time": "08:30 - 10:00",
            "subject": "Геодезический практикум",
            "teacher": "Руднев В.П.",
            "room": "ауд. 108"
          }
        ]
      }
    },
    "ТОРА-24": {
      "type": "standard",
      "days": {
        "Пн": [
          {
            "subgroup": "Общая",
            "number": 1,
            "time": "08:30 - 10:00",
            "subject": "Устройство автомобилей",
            "teacher": "Никитин А.В.",
            "room": "маст. 1"
          },
          {
            "subgroup": "Общая",
            "number": 2,
            "time": "10:15 - 11:45",
            "subject": "Техническая механика",
            "teacher": "Павлова И.Н.",
            "room": "ауд. 201"
          }
        ],
        "Вт": [
          {
            "subgroup": "Общая",
            "number": 1,
            "time": "08:30 - 10:00",
            "subject": "Электрооборудование автомобилей",
            "teacher": "Никитин А.В.",
            "room": "лаб. 104"
          }
        ],
        "Ср": [
          {
            "subgroup": "Общая",
            "number": 1,
            "time": "08:30 - 10:00",
            "subject": "Диагностика узлов и агрегатов",
            "teacher": "Никитин А.В.",
            "room": "маст. 1"
          }
        ],
        "Чт": [
          {
            "subgroup": "Общая",
            "number": 1,
            "time": "08:30 - 10:00",
            "subject": "Техническое обслуживание ДВС",
            "teacher": "Никитин А.В.",
            "room": "маст. 1"
          }
        ],
        "Пт": [
          {
            "subgroup": "Общая",
            "number": 1,
            "time": "08:30 - 10:00",
            "subject": "Слесарное дело и технические измерения",
            "teacher": "Фёдоров К.Л.",
            "room": "маст. 2"
          }
        ],
        "Сб": [
          {
            "subgroup": "Общая",
            "number": 1,
            "time": "08:30 - 10:00",
            "subject": "Практика в учебных мастерских",
            "teacher": "Никитин А.В.",
            "room": "маст. 1"
          }
        ]
      }
    }
  }
};

/**
 * Объявления портала СДО ЖГМК
 */
const COLLEGE_NEWS = [
  {
    id: 1,
    date: '01.12.2026',
    title: 'График учебной практики группы ИСП-24 (декабрь 2026)',
    excerpt: 'Опубликовано расписание учебной практики по подгруппам I и II на период с 1 по 28 декабря.',
    fullText: 'Утверждён график прохождения учебной практики студентами группы ИСП-24 с 1 по 28 декабря 2026 года (зам. директора по УПР Ю.А. Таничева). Занятия проводятся по подгруппам I и II в аудиториях 501, 516, 540 и 562. Используйте фильтр подгруппы в расписании для просмотра своего графика.'
  },
  {
    id: 2,
    date: '30.11.2026',
    title: 'Заказ справок через электронный деканат',
    excerpt: 'Подать заявку на справку об обучении или в военкомат можно онлайн в личном кабинете.',
    fullText: 'В системе СДО ЖГМК работает сервис подачи заявок на справки. После создания заявки отслеживайте её статус в журнале. Как только статус изменится на «Готово», документ можно получить в учебной части колледжа.'
  },
  {
    id: 3,
    date: '27.11.2026',
    title: 'Режим работы компьютерных лабораторий на практике',
    excerpt: 'Начало 1-й пары в 08:30. Просьба приходить за 10 минут до начала занятий.',
    fullText: 'Во время прохождения учебной практики в лабораториях 501, 516, 540 и 562 соблюдайте технику безопасности и правила внутреннего распорядка ЖГМК. Расписание звонков доступно в информационном блоке справа.'
  }
];

/**
 * Состояние приложения
 */
const appState = {
  scheduleRoot: null,
  currentGroup: 'ИСП-24',
  currentWeek: 'w1',
  currentSubgroup: 'all',
  currentDay: 'Вт',
  studentFilter: 'all',
  adminFilter: 'all'
};

/**
 * Экранирование HTML-символов для защиты от XSS
 * @param {string} str Исходная строка
 * @returns {string} Экранированная строка
 */
function escapeHTML(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Хеширование пароля с использованием btoa
 * @param {string} password Пароль в открытом виде
 * @returns {string} Закодированный хеш пароля
 */
function hashPassword(password) {
  const salted = `zhgmk_do_salt_${password}_2026`;
  return btoa(unescape(encodeURIComponent(salted)));
}

/**
 * Генерация SVG-аватара по инициалам пользователя
 * @param {string} fullName ФИО пользователя
 * @returns {string} Data URI SVG-изображения
 */
function generateDefaultAvatar(fullName) {
  const parts = (fullName || 'ЖГМК').trim().split(/\s+/);
  const initials = parts.length >= 2
    ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    : parts[0].slice(0, 2).toUpperCase();

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
    <rect width="120" height="120" fill="#0f5ca8"/>
    <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="Arial, sans-serif" font-size="44" font-weight="bold">${initials}</text>
  </svg>`;

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

/**
 * Безопасное чтение JSON из хранилища браузера
 * @param {Storage} storage localStorage или sessionStorage
 * @param {string} key Ключ
 * @param {any} fallback Значение по умолчанию
 * @returns {any} Данные
 */
function readStorage(storage, key, fallback) {
  require('./drawGameServer')(io);
  try {
    const raw = storage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    console.error(`Ошибка чтения хранилища (${key}):`, error);
    return fallback;
  }
}

/**
 * Безопасная запись JSON в хранилище браузера
 * @param {Storage} storage localStorage или sessionStorage
 * @param {string} key Ключ
 * @param {any} value Значение
 */
function writeStorage(storage, key, value) {
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Ошибка записи в хранилище (${key}):`, error);
  }
}

/**
 * Инициализация начальных пользователей и заявок в LocalStorage
 */
function seedInitialData() {
  const existingUsers = readStorage(localStorage, STORAGE_KEYS.USERS, null);
  if (Array.isArray(existingUsers) && existingUsers.length > 0) {
    let migratedUsers = false;
    existingUsers.forEach((u) => {
      if (u && typeof u.fullName === 'string' && u.fullName.includes('Возгрин')) {
        u.fullName = 'Емельянов Дмитрий Дмитриевич';
        migratedUsers = true;
      }
    });
    if (migratedUsers) {
      writeStorage(localStorage, STORAGE_KEYS.USERS, existingUsers);
    }
  }

  if (!existingUsers || !Array.isArray(existingUsers) || existingUsers.length === 0) {
    const defaultUsers = [
      {
        id: 'u_student_isp24',
        fullName: 'Емельянов Дмитрий Дмитриевич',
        group: 'ИСП-24',
        email: 'student@zhgmk.ru',
        passwordHash: hashPassword('student123'),
        role: 'student',
        avatar: ''
      },
      {
        id: 'u_admin_zhgmk',
        fullName: 'Таничева Юлия Александровна',
        group: 'Администрация',
        email: 'admin@zhgmk.ru',
        passwordHash: hashPassword('admin123'),
        role: 'admin',
        avatar: ''
      }
    ];
    writeStorage(localStorage, STORAGE_KEYS.USERS, defaultUsers);
  }

  const existingRequests = readStorage(localStorage, STORAGE_KEYS.REQUESTS, null);
  if (Array.isArray(existingRequests)) {
    let migratedReqs = false;
    existingRequests.forEach((r) => {
      if (r && typeof r.studentName === 'string' && r.studentName.includes('Возгрин')) {
        r.studentName = 'Емельянов Дмитрий Дмитриевич';
        migratedReqs = true;
      }
    });
    if (migratedReqs) {
      writeStorage(localStorage, STORAGE_KEYS.REQUESTS, existingRequests);
    }
  }
  if (!existingRequests || !Array.isArray(existingRequests)) {
    const defaultRequests = [
      {
        id: 201,
        userId: 'u_student_isp24',
        studentName: 'Емельянов Дмитрий Дмитриевич',
        group: 'ИСП-24',
        type: 'Справка об обучении (по месту требования)',
        reason: 'Для предоставления по месту прохождения практики',
        date: '30.11.2026',
        status: 'ready'
      },
      {
        id: 202,
        userId: 'u_student_isp24',
        studentName: 'Емельянов Дмитрий Дмитриевич',
        group: 'ИСП-24',
        type: 'Справка в военный комиссариат (Приложение №2)',
        reason: 'Для предоставления в военный комиссариат г. Железногорска',
        date: '01.12.2026',
        status: 'pending'
      }
    ];
    writeStorage(localStorage, STORAGE_KEYS.REQUESTS, defaultRequests);
  }
}

/**
 * Получение текущего авторизованного пользователя из SessionStorage + LocalStorage
 * @returns {Object|null} Объект пользователя или null
 */
function getCurrentUser() {
  const session = readStorage(sessionStorage, STORAGE_KEYS.SESSION, null);
  if (!session || !session.userId) return null;

  const users = readStorage(localStorage, STORAGE_KEYS.USERS, []);
  return users.find((user) => user.id === session.userId) || null;
}

/**
 * Инициализация темы оформления
 */
function initTheme() {
  const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME);
  const isDark = savedTheme === 'dark';
  document.body.classList.toggle('dark-theme', isDark);
  updateThemeButtonUI(isDark);
}

/**
 * Обновление кнопки переключения темы
 * @param {boolean} isDark Включена ли тёмная тема
 */
function updateThemeButtonUI(isDark) {
  const themeToggle = document.querySelector('#themeToggle');
  const themeIcon = document.querySelector('#themeIcon');
  const themeLabel = themeToggle.querySelector('.theme-label');

  themeToggle.setAttribute('aria-pressed', String(isDark));
  themeIcon.textContent = isDark ? '☀️' : '🌙';
  themeLabel.textContent = isDark ? 'Светлая тема' : 'Тёмная тема';
}

/**
 * Загрузка расписания из локального файла schedule.json через fetch
 * @returns {Promise<void>}
 */
async function loadScheduleJSON() {
  const loader = document.querySelector('#scheduleLoader');
  loader.classList.remove('hidden');

  try {
    const response = await fetch('./schedule.json');
    if (!response.ok) {
      throw new Error(`HTTP статус: ${response.status}`);
    }
    const data = await response.json();
    appState.scheduleRoot = data;
  } catch (error) {
    console.warn('Загрузка schedule.json по fetch недоступна (используется встроенная копия):', error);
    appState.scheduleRoot = FALLBACK_SCHEDULE_DATA;
  } finally {
    setTimeout(() => {
      loader.classList.add('hidden');
      renderSchedule();
    }, 200);
  }
}

/**
 * Определение текущего дня недели в формате Пн..Сб
 * @returns {string} Сокращённый день недели
 */
function getTodayShortName() {
  const daysMap = ['Пн', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
  const dayIndex = new Date().getDay();
  return daysMap[dayIndex] || 'Вт';
}

/**
 * Автоматическое определение текущей недели практики по календарной дате
 * @returns {string} Идентификатор недели (w1..w5)
 */
function detectCurrentPracticeWeek() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const d = now.getDate();

  if (y === 2026 && m === 12) {
    if (d <= 5) return 'w1';
    if (d <= 12) return 'w2';
    if (d <= 19) return 'w3';
    if (d <= 26) return 'w4';
    return 'w5';
  }
  return 'w1';
}

/**
 * Проверка, идёт ли указанная пара в текущий момент времени
 * @param {string} daySelected Выбранный день недели
 * @param {string} timeRange Интервал времени пары, например "08:30 - 10:00"
 * @returns {boolean} true, если пара активна прямо сейчас
 */
function isCurrentLessonActive(daySelected, timeRange) {
  if (daySelected !== getTodayShortName()) return false;

  const parts = timeRange.split('-').map((s) => s.trim());
  if (parts.length !== 2) return false;

  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const [startH, startM] = parts[0].split(':').map(Number);
  const [endH, endM] = parts[1].split(':').map(Number);

  const startTotal = startH * 60 + startM;
  const endTotal = endH * 60 + endM;

  return currentMinutes >= startTotal && currentMinutes <= endTotal;
}

/**
 * Шаблон строки таблицы расписания
 * @param {Object} lesson Данные о паре
 * @param {boolean} isActive Идёт ли пара сейчас
 * @returns {string} HTML-строка <tr>
 */
function createScheduleRowHTML(lesson, isActive) {
  const subLabel = lesson.subgroup === 'I'
    ? '<span class="badge badge-sub-1">Подгруппа I</span>'
    : lesson.subgroup === 'II'
      ? '<span class="badge badge-sub-2">Подгруппа II</span>'
      : '<span class="badge badge-cancelled">Вся группа</span>';

  const statusBadge = isActive
    ? '<span class="badge badge-info">Идёт сейчас</span>'
    : '<span class="badge badge-cancelled">По расписанию</span>';

  return `
    <tr class="${isActive ? 'active' : ''}">
      <td data-label="Подгруппа">${subLabel}</td>
      <td data-label="Пара"><strong>${escapeHTML(lesson.number)} пара</strong></td>
      <td data-label="Время">${escapeHTML(lesson.time)}</td>
      <td data-label="Дисциплина"><strong>${escapeHTML(lesson.subject)}</strong></td>
      <td data-label="Аудитория">${escapeHTML(lesson.room)}</td>
      <td data-label="Преподаватель">${escapeHTML(lesson.teacher)}</td>
      <td data-label="Статус">${statusBadge}</td>
    </tr>
  `;
}

/**
 * Отрисовка расписания занятий с учётом группы, недели практики, подгруппы и дня недели
 */
function renderSchedule() {
  if (!appState.scheduleRoot || !appState.scheduleRoot.groups) return;

  const tbody = document.querySelector('#scheduleTableBody');
  const banner = document.querySelector('#currentTimeBanner');
  const weekWrap = document.querySelector('#weekFilterWrap');
  const subgroupWrap = document.querySelector('#subgroupFilterWrap');
  const approvalSub = document.querySelector('#scheduleApprovalSubtitle');

  const groupObj = appState.scheduleRoot.groups[appState.currentGroup];
  if (!groupObj) return;

  const isPracticeGroup = groupObj.type === 'practice_weeks';
  weekWrap.classList.toggle('hidden', !isPracticeGroup);
  subgroupWrap.classList.toggle('hidden', !isPracticeGroup);
  approvalSub.classList.toggle('hidden', !isPracticeGroup);

  let lessons = [];
  let dateMap = {};
  let selectedDateText = '';

  if (isPracticeGroup) {
    const weekObj = groupObj.weeks.find((w) => w.id === appState.currentWeek) || groupObj.weeks[0];
    dateMap = weekObj.dates || {};
    selectedDateText = dateMap[appState.currentDay] ? ` (${dateMap[appState.currentDay]})` : '';

    const rawLessons = (weekObj.days && weekObj.days[appState.currentDay]) || [];
    lessons = appState.currentSubgroup === 'all'
      ? rawLessons
      : rawLessons.filter((item) => item.subgroup === appState.currentSubgroup);
  } else {
    lessons = (groupObj.days && groupObj.days[appState.currentDay]) || [];
  }

  document.querySelectorAll('#dayTabs .day-tab').forEach((btn) => {
    const dayKey = btn.dataset.day;
    const active = dayKey === appState.currentDay;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));

    const dateSpan = btn.querySelector('.day-date');
    if (dateSpan) {
      dateSpan.textContent = isPracticeGroup && dateMap[dayKey] ? dateMap[dayKey] : '';
    }
  });

  const now = new Date();
  const formattedTime = now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  const subText = isPracticeGroup
    ? (appState.currentSubgroup === 'all' ? 'все подгруппы' : `подгруппа ${appState.currentSubgroup}`)
    : 'основное расписание';

  banner.textContent = `Группа: ${appState.currentGroup} • День: ${appState.currentDay}${selectedDateText} • Фильтр: ${subText} • Текущее время: ${formattedTime}`;

  tbody.innerHTML = '';

  if (lessons.length === 0) {
    tbody.insertAdjacentHTML(
      'beforeend',
      '<tr><td colspan="7" data-label="Информация" class="text-center">На выбранный день занятий по графику нет</td></tr>'
    );
    return;
  }

  const rowsHTML = lessons
    .map((lesson) => createScheduleRowHTML(lesson, isCurrentLessonActive(appState.currentDay, lesson.time)))
    .join('');

  tbody.insertAdjacentHTML('beforeend', rowsHTML);
}

/**
 * Описание статусов заявок
 * @param {string} status Код статуса
 * @returns {{label: string, className: string}} Название и класс бейджа
 */
function getStatusMeta(status) {
  const map = {
    pending: { label: 'На рассмотрении', className: 'badge-pending' },
    ready: { label: 'Готово', className: 'badge-ready' },
    rejected: { label: 'Отклонено', className: 'badge-rejected' },
    cancelled: { label: 'Отменено', className: 'badge-cancelled' }
  };
  return map[status] || { label: status, className: 'badge-cancelled' };
}

/**
 * Шаблон строки заявки студента
 * @param {Object} req Объект заявки
 * @returns {string} HTML-строка <tr>
 */
function createStudentRequestRowHTML(req) {
  const statusMeta = getStatusMeta(req.status);
  const cancelBtn = req.status === 'pending'
    ? `<button type="button" class="btn btn-danger btn-sm" data-action="cancel-request" data-id="${req.id}">Отменить</button>`
    : '';

  return `
    <tr>
      <td data-label="№">#${escapeHTML(req.id)}</td>
      <td data-label="Дата">${escapeHTML(req.date)}</td>
      <td data-label="Тип справки"><strong>${escapeHTML(req.type)}</strong></td>
      <td data-label="Причина">${escapeHTML(req.reason)}</td>
      <td data-label="Статус"><span class="badge ${statusMeta.className}">${statusMeta.label}</span></td>
      <td data-label="Действия">
        <div class="actions-cell">
          <button type="button" class="btn btn-secondary btn-sm" data-action="view-request" data-id="${req.id}">Детали</button>
          ${cancelBtn}
        </div>
      </td>
    </tr>
  `;
}

/**
 * Отрисовка списка заявок текущего студента
 */
function renderStudentRequests() {
  const user = getCurrentUser();
  if (!user) return;

  const tbody = document.querySelector('#studentRequestsBody');
  const allRequests = readStorage(localStorage, STORAGE_KEYS.REQUESTS, []);
  const userRequests = allRequests.filter((r) => r.userId === user.id);

  const filtered = appState.studentFilter === 'all'
    ? userRequests
    : userRequests.filter((r) => r.status === appState.studentFilter);

  tbody.innerHTML = '';

  if (filtered.length === 0) {
    tbody.insertAdjacentHTML(
      'beforeend',
      '<tr><td colspan="6" data-label="Информация" class="text-center">Заявок по выбранному фильтру не найдено</td></tr>'
    );
    return;
  }

  tbody.insertAdjacentHTML('beforeend', filtered.map((req) => createStudentRequestRowHTML(req)).join(''));
}

/**
 * Шаблон строки заявки в панели администратора
 * @param {Object} req Объект заявки
 * @returns {string} HTML-строка <tr>
 */
function createAdminRequestRowHTML(req) {
  const statusMeta = getStatusMeta(req.status);

  return `
    <tr>
      <td data-label="№">#${escapeHTML(req.id)}</td>
      <td data-label="Студент"><strong>${escapeHTML(req.studentName)}</strong></td>
      <td data-label="Группа">${escapeHTML(req.group)}</td>
      <td data-label="Тип справки">${escapeHTML(req.type)}</td>
      <td data-label="Причина">${escapeHTML(req.reason)}</td>
      <td data-label="Статус"><span class="badge ${statusMeta.className}">${statusMeta.label}</span></td>
      <td data-label="Решение">
        <div class="actions-cell">
          <button type="button" class="btn btn-success btn-sm" data-action="admin-ready" data-id="${req.id}">Готово</button>
          <button type="button" class="btn btn-danger btn-sm" data-action="admin-reject" data-id="${req.id}">Отклонено</button>
        </div>
      </td>
    </tr>
  `;
}

/**
 * Отрисовка всех заявок в панели администратора
 */
function renderAdminRequests() {
  const tbody = document.querySelector('#adminRequestsBody');
  const allRequests = readStorage(localStorage, STORAGE_KEYS.REQUESTS, []);

  const filtered = appState.adminFilter === 'all'
    ? allRequests
    : allRequests.filter((r) => r.status === appState.adminFilter);

  tbody.innerHTML = '';

  if (filtered.length === 0) {
    tbody.insertAdjacentHTML(
      'beforeend',
      '<tr><td colspan="7" data-label="Информация" class="text-center">Заявок не найдено</td></tr>'
    );
    return;
  }

  tbody.insertAdjacentHTML('beforeend', filtered.map((req) => createAdminRequestRowHTML(req)).join(''));
}

/**
 * Шаблон карточки объявления СДО ЖГМК
 * @param {Object} newsItem Объект объявления
 * @returns {string} HTML-строка
 */
function createNewsCardHTML(newsItem) {
  return `
    <article class="news-item">
      <time class="news-date">${escapeHTML(newsItem.date)}</time>
      <h4 class="news-item-title">${escapeHTML(newsItem.title)}</h4>
      <p class="news-excerpt">${escapeHTML(newsItem.excerpt)}</p>
      <button type="button" class="btn btn-secondary btn-sm" data-news-id="${newsItem.id}">Открыть объявление</button>
    </article>
  `;
}

/**
 * Отрисовка блока объявлений ДО
 */
function renderNews() {
  const container = document.querySelector('#newsList');
  container.innerHTML = '';
  container.insertAdjacentHTML('beforeend', COLLEGE_NEWS.map((item) => createNewsCardHTML(item)).join(''));
}

/**
 * Открытие модального окна
 * @param {string} title Заголовок окна
 * @param {string} bodyHTML HTML содержимого
 * @param {string} footerHTML HTML кнопок подвала
 */
function openModal(title, bodyHTML, footerHTML = '') {
  const overlay = document.querySelector('#modalOverlay');
  document.querySelector('#modalTitle').textContent = title;
  document.querySelector('#modalBody').innerHTML = bodyHTML;
  document.querySelector('#modalFooter').innerHTML = footerHTML || `
    <button type="button" class="btn btn-primary" data-modal-close="true">Закрыть</button>
  `;

  overlay.classList.add('open');
  overlay.setAttribute('aria-hidden', 'false');
  document.querySelector('#modalCloseBtn').focus();
}

/**
 * Закрытие модального окна
 */
function closeModal() {
  const overlay = document.querySelector('#modalOverlay');
  overlay.classList.remove('open');
  overlay.setAttribute('aria-hidden', 'true');
}

/**
 * Обновление шапки и формы профиля данными авторизованного пользователя
 * @param {Object} user Объект пользователя
 */
function populateUserUI(user) {
  const avatarSrc = user.avatar && user.avatar.trim() !== ''
    ? user.avatar.trim()
    : generateDefaultAvatar(user.fullName);

  const headerAvatar = document.querySelector('#headerAvatar');
  const profileAvatar = document.querySelector('#profileAvatarPreview');

  headerAvatar.src = avatarSrc;
  profileAvatar.src = avatarSrc;

  headerAvatar.onerror = () => { headerAvatar.src = generateDefaultAvatar(user.fullName); };
  profileAvatar.onerror = () => { profileAvatar.src = generateDefaultAvatar(user.fullName); };

  document.querySelector('#headerUserName').textContent = user.fullName;
  document.querySelector('#headerUserRole').textContent =
    user.role === 'admin' ? 'Администратор СДО' : `Группа ${user.group}`;

  document.querySelector('#profileDisplayName').textContent = user.fullName;
  document.querySelector('#profileRoleBadge').textContent =
    user.role === 'admin' ? 'Администратор колледжа' : `Студент • Группа ${user.group}`;

  document.querySelector('#profFullName').value = user.fullName;
  document.querySelector('#profGroup').value = user.group;
  document.querySelector('#profEmail').value = user.email;
  document.querySelector('#profAvatar').value = user.avatar || '';

  document.querySelector('#adminNavItem').classList.toggle('hidden', user.role !== 'admin');
}

/**
 * Переключение разделов портала без перезагрузки страницы
 * @param {string} sectionName Имя раздела
 */
function switchWorkspaceSection(sectionName) {
  const user = getCurrentUser();
  if (!user) {
    updateAuthVisibility();
    return;
  }

  if (sectionName === 'admin' && user.role !== 'admin') {
    sectionName = 'schedule';
  }

  const titlesMap = {
    schedule: 'График практики и расписание',
    requests: 'Электронный деканат (Заявки на справки)',
    admin: 'Панель администратора учебной части',
    profile: 'Профиль пользователя'
  };

  document.querySelector('#breadcrumbCurrent').textContent = titlesMap[sectionName] || 'Личный кабинет';

  document.querySelectorAll('.content-section').forEach((sec) => {
    sec.classList.toggle('hidden', sec.id !== `section-${sectionName}`);
  });

  document.querySelectorAll('.nav-link').forEach((link) => {
    link.classList.toggle('active', link.dataset.section === sectionName);
  });

  const mainNav = document.querySelector('#mainNav');
  const burgerBtn = document.querySelector('#burgerBtn');
  mainNav.classList.remove('mobile-open');
  burgerBtn.setAttribute('aria-expanded', 'false');

  if (sectionName === 'schedule') renderSchedule();
  if (sectionName === 'requests') renderStudentRequests();
  if (sectionName === 'admin') renderAdminRequests();
}

/**
 * Проверка сессии и защита закрытых страниц
 */
function updateAuthVisibility() {
  const user = getCurrentUser();
  const authSection = document.querySelector('#authSection');
  const workspace = document.querySelector('#appWorkspace');
  const mainNav = document.querySelector('#mainNav');
  const headerUserBox = document.querySelector('#headerUserBox');
  const burgerBtn = document.querySelector('#burgerBtn');

  if (!user) {
    authSection.classList.remove('hidden');
    workspace.classList.add('hidden');
    mainNav.classList.add('hidden');
    headerUserBox.classList.add('hidden');
    burgerBtn.classList.add('hidden');
    burgerBtn.classList.remove('is-authenticated');
    return;
  }

  authSection.classList.add('hidden');
  workspace.classList.remove('hidden');
  mainNav.classList.remove('hidden');
  headerUserBox.classList.remove('hidden');
  burgerBtn.classList.remove('hidden');
  burgerBtn.classList.add('is-authenticated');

  const savedGroup = localStorage.getItem(STORAGE_KEYS.GROUP);
  if (savedGroup && document.querySelector(`#groupSelect option[value="${savedGroup}"]`)) {
    appState.currentGroup = savedGroup;
  } else if (document.querySelector(`#groupSelect option[value="${user.group}"]`)) {
    appState.currentGroup = user.group;
  }
  document.querySelector('#groupSelect').value = appState.currentGroup;

  const savedWeek = localStorage.getItem(STORAGE_KEYS.WEEK);
  if (savedWeek && document.querySelector(`#weekSelect option[value="${savedWeek}"]`)) {
    appState.currentWeek = savedWeek;
  }
  document.querySelector('#weekSelect').value = appState.currentWeek;

  const savedSubgroup = localStorage.getItem(STORAGE_KEYS.SUBGROUP);
  if (savedSubgroup && document.querySelector(`#subgroupSelect option[value="${savedSubgroup}"]`)) {
    appState.currentSubgroup = savedSubgroup;
  }
  document.querySelector('#subgroupSelect').value = appState.currentSubgroup;

  populateUserUI(user);
  renderNews();
  switchWorkspaceSection('schedule');
}

/**
 * Живая валидация поля формы
 * @param {HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement} input Поле
 * @param {HTMLElement} errorEl Контейнер текста ошибки
 * @param {string} customMsg Текст ошибки шаблона
 * @returns {boolean} Валидно ли поле
 */
function validateField(input, errorEl, customMsg = '') {
  const value = input.value.trim();
  let errorText = '';

  if (input.hasAttribute('required') && value === '') {
    errorText = 'Поле обязательно для заполнения.';
  } else if (input.hasAttribute('minlength') && value.length < Number(input.getAttribute('minlength'))) {
    errorText = `Минимальная длина: ${input.getAttribute('minlength')} символов.`;
  } else if (input.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    errorText = 'Укажите корректный адрес электронной почты.';
  } else if (input.type === 'url' && value !== '' && !/^https?:\/\/.+/.test(value)) {
    errorText = 'URL должен начинаться с http:// или https://';
  } else if (input.hasAttribute('pattern') && value !== '' && !new RegExp(input.getAttribute('pattern')).test(value)) {
    errorText = customMsg || 'Неверный формат данных.';
  }

  input.classList.toggle('input-error', Boolean(errorText));
  if (errorEl) errorEl.textContent = errorText;
  return !errorText;
}

/**
 * Проверка формы регистрации на лету
 * @returns {boolean} Валидна ли форма
 */
function validateRegisterFormLive() {
  const vName = validateField(
    document.querySelector('#regFullName'),
    document.querySelector('#regFullNameError'),
    'Используйте только буквы, пробелы и дефис.'
  );
  const vGroup = validateField(
    document.querySelector('#regGroup'),
    document.querySelector('#regGroupError')
  );
  const vEmail = validateField(
    document.querySelector('#regEmail'),
    document.querySelector('#regEmailError')
  );
  const vPass = validateField(
    document.querySelector('#regPassword'),
    document.querySelector('#regPasswordError')
  );

  const isValid = vName && vGroup && vEmail && vPass;
  document.querySelector('#regSubmitBtn').disabled = !isValid;
  return isValid;
}

/**
 * Регистрация обработчиков событий
 */
function setupEventListeners() {
  document.querySelector('#themeToggle').addEventListener('click', () => {
    const isDark = document.body.classList.toggle('dark-theme');
    localStorage.setItem(STORAGE_KEYS.THEME, isDark ? 'dark' : 'light');
    updateThemeButtonUI(isDark);
  });

  const burgerBtn = document.querySelector('#burgerBtn');
  const mainNav = document.querySelector('#mainNav');
  burgerBtn.addEventListener('click', () => {
    const isOpen = mainNav.classList.toggle('mobile-open');
    burgerBtn.setAttribute('aria-expanded', String(isOpen));
  });

  mainNav.addEventListener('click', (event) => {
    const navBtn = event.target.closest('.nav-link');
    if (navBtn && navBtn.dataset.section) {
      switchWorkspaceSection(navBtn.dataset.section);
    }
  });

  document.querySelector('#logoutBtn').addEventListener('click', () => {
    sessionStorage.removeItem(STORAGE_KEYS.SESSION);
    updateAuthVisibility();
  });

  const tabLoginBtn = document.querySelector('#tabLoginBtn');
  const tabRegisterBtn = document.querySelector('#tabRegisterBtn');
  const loginForm = document.querySelector('#loginForm');
  const registerForm = document.querySelector('#registerForm');

  tabLoginBtn.addEventListener('click', () => {
    tabLoginBtn.classList.add('active');
    tabRegisterBtn.classList.remove('active');
    loginForm.classList.remove('hidden');
    registerForm.classList.add('hidden');
  });

  tabRegisterBtn.addEventListener('click', () => {
    tabRegisterBtn.classList.add('active');
    tabLoginBtn.classList.remove('active');
    registerForm.classList.remove('hidden');
    loginForm.classList.add('hidden');
  });

  loginForm.addEventListener('click', (event) => {
    const demoBtn = event.target.closest('[data-demo]');
    if (!demoBtn) return;

    if (demoBtn.dataset.demo === 'student') {
      document.querySelector('#loginEmail').value = 'student@zhgmk.ru';
      document.querySelector('#loginPassword').value = 'student123';
    } else {
      document.querySelector('#loginEmail').value = 'admin@zhgmk.ru';
      document.querySelector('#loginPassword').value = 'admin123';
    }
    document.querySelector('#loginFormAlert').classList.add('hidden');
  });

  loginForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const emailInput = document.querySelector('#loginEmail');
    const passInput = document.querySelector('#loginPassword');
    const alertBox = document.querySelector('#loginFormAlert');

    const okEmail = validateField(emailInput, document.querySelector('#loginEmailError'));
    const okPass = validateField(passInput, document.querySelector('#loginPasswordError'));
    if (!okEmail || !okPass) return;

    const users = readStorage(localStorage, STORAGE_KEYS.USERS, []);
    const found = users.find(
      (u) => u.email.toLowerCase() === emailInput.value.trim().toLowerCase() &&
             u.passwordHash === hashPassword(passInput.value)
    );

    if (!found) {
      alertBox.textContent = 'Ошибка входа: неверный логин или пароль.';
      alertBox.className = 'form-alert alert-error';
      alertBox.classList.remove('hidden');
      return;
    }

    alertBox.classList.add('hidden');
    writeStorage(sessionStorage, STORAGE_KEYS.SESSION, { userId: found.id });
    loginForm.reset();
    updateAuthVisibility();
  });

  registerForm.addEventListener('input', validateRegisterFormLive);
  registerForm.addEventListener('change', validateRegisterFormLive);

  registerForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!validateRegisterFormLive()) return;

    const fullName = document.querySelector('#regFullName').value.trim();
    const group = document.querySelector('#regGroup').value;
    const email = document.querySelector('#regEmail').value.trim();
    const password = document.querySelector('#regPassword').value;
    const alertBox = document.querySelector('#regFormAlert');

    const users = readStorage(localStorage, STORAGE_KEYS.USERS, []);
    if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
      alertBox.textContent = 'Пользователь с таким Email уже зарегистрирован в системе.';
      alertBox.className = 'form-alert alert-error';
      alertBox.classList.remove('hidden');
      return;
    }

    const newUser = {
      id: `u_${Date.now()}`,
      fullName,
      group,
      email,
      passwordHash: hashPassword(password),
      role: 'student',
      avatar: ''
    };

    users.push(newUser);
    writeStorage(localStorage, STORAGE_KEYS.USERS, users);
    writeStorage(sessionStorage, STORAGE_KEYS.SESSION, { userId: newUser.id });

    alertBox.classList.add('hidden');
    registerForm.reset();
    document.querySelector('#regSubmitBtn').disabled = true;
    updateAuthVisibility();
  });

  document.querySelector('#groupSelect').addEventListener('change', (event) => {
    appState.currentGroup = event.target.value;
    localStorage.setItem(STORAGE_KEYS.GROUP, appState.currentGroup);
    renderSchedule();
  });

  document.querySelector('#weekSelect').addEventListener('change', (event) => {
    appState.currentWeek = event.target.value;
    localStorage.setItem(STORAGE_KEYS.WEEK, appState.currentWeek);
    renderSchedule();
  });

  document.querySelector('#subgroupSelect').addEventListener('change', (event) => {
    appState.currentSubgroup = event.target.value;
    localStorage.setItem(STORAGE_KEYS.SUBGROUP, appState.currentSubgroup);
    renderSchedule();
  });

  document.querySelector('#dayTabs').addEventListener('click', (event) => {
    const tabBtn = event.target.closest('.day-tab');
    if (!tabBtn) return;
    appState.currentDay = tabBtn.dataset.day;
    renderSchedule();
  });

  const reqReasonInput = document.querySelector('#reqReason');
  const reqReasonError = document.querySelector('#reqReasonError');
  const reqReasonCounter = document.querySelector('#reqReasonCounter');
  const reqSubmitBtn = document.querySelector('#reqSubmitBtn');

  reqReasonInput.addEventListener('input', () => {
    const len = reqReasonInput.value.trim().length;
    reqReasonCounter.textContent = `${len} / 10`;
    const isValid = validateField(reqReasonInput, reqReasonError);
    reqSubmitBtn.disabled = !isValid;
  });

  document.querySelector('#requestForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const user = getCurrentUser();
    if (!user) return;

    if (!validateField(reqReasonInput, reqReasonError)) return;

    const requests = readStorage(localStorage, STORAGE_KEYS.REQUESTS, []);
    const nextId = requests.length > 0 ? Math.max(...requests.map((r) => r.id)) + 1 : 201;

    const newRequest = {
      id: nextId,
      userId: user.id,
      studentName: user.fullName,
      group: user.group,
      type: document.querySelector('#reqType').value,
      reason: reqReasonInput.value.trim(),
      date: new Date().toLocaleDateString('ru-RU'),
      status: 'pending'
    };

    requests.unshift(newRequest);
    writeStorage(localStorage, STORAGE_KEYS.REQUESTS, requests);

    event.target.reset();
    reqReasonCounter.textContent = '0 / 10';
    reqSubmitBtn.disabled = true;
    renderStudentRequests();
  });

  document.querySelector('#studentStatusFilters').addEventListener('click', (event) => {
    const btn = event.target.closest('.filter-btn');
    if (!btn) return;
    appState.studentFilter = btn.dataset.status;

    document.querySelectorAll('#studentStatusFilters .filter-btn').forEach((b) => {
      b.classList.toggle('active', b === btn);
    });
    renderStudentRequests();
  });

  document.querySelector('#studentRequestsBody').addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-action]');
    if (!btn) return;

    const reqId = Number(btn.dataset.id);
    const requests = readStorage(localStorage, STORAGE_KEYS.REQUESTS, []);
    const targetReq = requests.find((r) => r.id === reqId);
    if (!targetReq) return;

    if (btn.dataset.action === 'view-request') {
      const meta = getStatusMeta(targetReq.status);
      openModal(
        `Карточка заявки №${targetReq.id}`,
        `
          <p><strong>Дата подачи:</strong> ${escapeHTML(targetReq.date)}</p>
          <p><strong>Документ:</strong> ${escapeHTML(targetReq.type)}</p>
          <p><strong>Причина / назначение:</strong> ${escapeHTML(targetReq.reason)}</p>
          <p><strong>Статус:</strong> <span class="badge ${meta.className}">${meta.label}</span></p>
        `
      );
    }

    if (btn.dataset.action === 'cancel-request') {
      openModal(
        'Отмена заявки на справку',
        `<p>Вы действительно хотите отменить заявку <strong>№${targetReq.id}</strong> («${escapeHTML(targetReq.type)}»)?</p>`,
        `
          <button type="button" class="btn btn-secondary" data-modal-close="true">Оставить</button>
          <button type="button" class="btn btn-danger" id="confirmCancelReqBtn" data-id="${targetReq.id}">Подтвердить отмену</button>
        `
      );
    }
  });

  document.querySelector('#adminStatusFilters').addEventListener('click', (event) => {
    const btn = event.target.closest('.filter-btn');
    if (!btn) return;
    appState.adminFilter = btn.dataset.status;

    document.querySelectorAll('#adminStatusFilters .filter-btn').forEach((b) => {
      b.classList.toggle('active', b === btn);
    });
    renderAdminRequests();
  });

  document.querySelector('#adminRequestsBody').addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-action]');
    if (!btn) return;

    const reqId = Number(btn.dataset.id);
    const requests = readStorage(localStorage, STORAGE_KEYS.REQUESTS, []);
    const targetReq = requests.find((r) => r.id === reqId);
    if (!targetReq) return;

    if (btn.dataset.action === 'admin-ready') {
      targetReq.status = 'ready';
    } else if (btn.dataset.action === 'admin-reject') {
      targetReq.status = 'rejected';
    }

    writeStorage(localStorage, STORAGE_KEYS.REQUESTS, requests);
    renderAdminRequests();
  });

  document.querySelector('#profileForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const user = getCurrentUser();
    if (!user) return;

    const nameInput = document.querySelector('#profFullName');
    const emailInput = document.querySelector('#profEmail');
    const avatarInput = document.querySelector('#profAvatar');
    const alertBox = document.querySelector('#profileAlert');

    const okName = validateField(nameInput, document.querySelector('#profFullNameError'));
    const okEmail = validateField(emailInput, document.querySelector('#profEmailError'));
    const okAvatar = validateField(avatarInput, document.querySelector('#profAvatarError'));
    if (!okName || !okEmail || !okAvatar) return;

    const users = readStorage(localStorage, STORAGE_KEYS.USERS, []);
    const idx = users.findIndex((u) => u.id === user.id);
    if (idx === -1) return;

    users[idx].fullName = nameInput.value.trim();
    users[idx].group = document.querySelector('#profGroup').value;
    users[idx].email = emailInput.value.trim();
    users[idx].avatar = avatarInput.value.trim();

    writeStorage(localStorage, STORAGE_KEYS.USERS, users);
    populateUserUI(users[idx]);

    alertBox.textContent = 'Данные учётной записи успешно обновлены.';
    alertBox.className = 'form-alert alert-success';
    alertBox.classList.remove('hidden');
    setTimeout(() => alertBox.classList.add('hidden'), 3000);
  });

  document.querySelector('#newsList').addEventListener('click', (event) => {
    const newsBtn = event.target.closest('button[data-news-id]');
    if (!newsBtn) return;

    const newsId = Number(newsBtn.dataset.newsId);
    const article = COLLEGE_NEWS.find((n) => n.id === newsId);
    if (!article) return;

    openModal(
      article.title,
      `
        <p class="news-date">Дата публикации: ${escapeHTML(article.date)}</p>
        <p>${escapeHTML(article.fullText)}</p>
      `
    );
  });

  const modalOverlay = document.querySelector('#modalOverlay');
  modalOverlay.addEventListener('click', (event) => {
    if (event.target === modalOverlay || event.target.closest('[data-modal-close="true"]') || event.target.id === 'modalCloseBtn') {
      closeModal();
      return;
    }

    const confirmBtn = event.target.closest('#confirmCancelReqBtn');
    if (confirmBtn) {
      const reqId = Number(confirmBtn.dataset.id);
      const requests = readStorage(localStorage, STORAGE_KEYS.REQUESTS, []);
      const target = requests.find((r) => r.id === reqId);
      if (target) {
        target.status = 'cancelled';
        writeStorage(localStorage, STORAGE_KEYS.REQUESTS, requests);
        renderStudentRequests();
      }
      closeModal();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && modalOverlay.classList.contains('open')) {
      closeModal();
    }
  });
}

/**
 * Запуск портала СДО ЖГМК после загрузки DOM
 */
document.addEventListener('DOMContentLoaded', async () => {
  seedInitialData();
  initTheme();
  appState.currentDay = getTodayShortName();
  appState.currentWeek = detectCurrentPracticeWeek();
  setupEventListeners();
  updateAuthVisibility();
  await loadScheduleJSON();
});
