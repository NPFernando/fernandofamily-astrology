// Historical offsets can include seconds, which Date.parse does not accept.
export function epoch(at: string) {
  const zone = at.slice(19);
  const [hours, minutes, seconds = 0] = zone.slice(1).split(":").map(Number);
  const offset =
    zone === "Z"
      ? 0
      : (zone.startsWith("-") ? -1 : 1) *
        (hours * 3600 + minutes * 60 + seconds);
  return Date.parse(at.slice(0, 19) + "Z") - offset * 1000;
}

export function localTime(ms: number, timeZone: string) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
    timeZoneName: "longOffset",
  })
    .format(ms)
    .replace("GMT", "UTC");
}

export function changeTime(at: string) {
  return (
    at.slice(0, 19).replace("T", " ") +
    " UTC" +
    at.slice(19).replace("Z", "+00:00")
  );
}
