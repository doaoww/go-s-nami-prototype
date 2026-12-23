/* Builds the participation service from the demo data (a real app would load this from the API). */
const SVC = Svc.createService();
const BOOT_AT = Date.now();
(function seedService() {
  const at = (min) => BOOT_AT - (min || 0) * 60000;
  const seed = (m, list, status) => (list || []).forEach((e, i) => { const [u, min] = Array.isArray(e) ? e : [e, 60 * (list.length - i)]; SVC.seedParticipation(m.id, u, status, at(min)); });
  MEETINGS.forEach((m) => {
    m.capacity = m.systemHost ? m.seats : m.seats + 1;
    m.approvalRequired = !!m.confirm;
    m.visibility = m.visibility || "public";
    m.photoUrl = m.photoUrl || null;
    m.ended = m.day === "past";
    SVC.seedMeeting(m);
    seed(m, m.going, "going"); seed(m, m.requests, "requested"); seed(m, m.waitlist, "waitlisted");
  });
  MY_START.in.forEach((id) => SVC.seedParticipation(id, "me", "going", at(30)));
  MY_START.pending.forEach((id) => SVC.seedParticipation(id, "me", "requested", at(60)));
  /* social graph: I follow artur, zhenya, alina; timur, madina, zhenya and artur follow me (zhenya + artur = friends) */
  ["artur", "zhenya", "alina"].forEach((u) => SVC.follow("me", u));
  ["timur", "madina", "zhenya", "artur"].forEach((u) => SVC.follow(u, "me"));
})();
