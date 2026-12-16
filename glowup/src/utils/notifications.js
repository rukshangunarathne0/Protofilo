// Smart Web Notifications + Chime + RFC-5545 .ics Phone Calendar Exporter

export function getNotificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

export async function requestNotificationAccess() {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

export function playSoftChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.11);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.11 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.11 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.3);
    });
  } catch {
    // Ignore audio context autoplay errors
  }
}

export function fireRoutineNotification(title, body) {
  playSoftChime();
  if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
    try {
      new Notification(`APEX • ${title}`, {
        body,
        silent: false,
      });
    } catch {
      // Fallback handled by in-app banner
    }
  }
}

const DAY_TO_ICS = {
  Mon: 'MO',
  Tue: 'TU',
  Wed: 'WE',
  Thu: 'TH',
  Fri: 'FR',
  Sat: 'SA',
  Sun: 'SU',
};

function pad2(n) {
  return String(n).padStart(2, '0');
}

/**
 * Generates an .ics calendar file with native phone alarms (VALARM)
 * so reminders fire reliably on Redmi 14C / Android / iOS even when the browser is closed.
 */
export function downloadRoutineCalendarICS(routines) {
  const now = new Date();
  const y = now.getFullYear();
  const m = pad2(now.getMonth() + 1);
  const d = pad2(now.getDate());
  const dtStamp = `${y}${m}${d}T000000Z`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//APEX Glow-Up OS//Rukshan Routine//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];

  routines
    .filter((r) => r.notifyEnabled)
    .forEach((r) => {
      const [hh, mm] = (r.time || '07:00').split(':').map((x) => parseInt(x, 10) || 0);
      const endMin = hh * 60 + mm + 15;
      const eh = pad2(Math.floor(endMin / 60) % 24);
      const em = pad2(endMin % 60);
      const byDay = (r.days || []).map((day) => DAY_TO_ICS[day]).filter(Boolean).join(',');
      const esc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

      lines.push(
        'BEGIN:VEVENT',
        `UID:${r.id}@apex-glowup.local`,
        `DTSTAMP:${dtStamp}`,
        `DTSTART:${y}${m}${d}T${pad2(hh)}${pad2(mm)}00`,
        `DTEND:${y}${m}${d}T${eh}${em}00`,
        `RRULE:FREQ=WEEKLY;BYDAY=${byDay || 'MO,TU,WE,TH,FR,SA,SU'}`,
        `SUMMARY:${esc(`APEX: ${r.title}`)}`,
        `DESCRIPTION:${esc(r.detail)}`,
        'BEGIN:VALARM',
        'TRIGGER:-PT0M',
        'ACTION:DISPLAY',
        `DESCRIPTION:${esc(r.title)}`,
        'END:VALARM',
        'END:VEVENT'
      );
    });

  lines.push('END:VCALENDAR');
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'APEX_Rukshan_Routine_Alerts.ics';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
