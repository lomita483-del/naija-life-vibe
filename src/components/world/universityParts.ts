/** Enterable buildings of Michael City University (the Administration block keeps the original slug "michael-university"). */
export type UniPart = { id: string; name: string; icon: string; descr: string; kind: "faculty" | "library" | "centre" | "hall" | "lab" | "sport" | "hostel" | "works" };
export const UNI_SLUG_PREFIX = "michael-uni-";
export const uniSlug = (id: string) => UNI_SLUG_PREFIX + id;
export const isUniSlug = (slug: string) => slug === "michael-university" || slug.startsWith(UNI_SLUG_PREFIX);
export const UNI_PARTS: UniPart[] = [
  { id: "library", name: "University Library", icon: "library", kind: "library", descr: "Reading halls, research floor, computer lab and study carrels." },
  { id: "student-centre", name: "Student Centre", icon: "cafe", kind: "centre", descr: "SUG office, lounge, cafeteria, food court, store and information centre." },
  { id: "auditorium", name: "University Auditorium", icon: "hall", kind: "hall", descr: "Convocation hall for matriculation, convocation and big events." },
  { id: "lecture-a", name: "Lecture Theatre A", icon: "school", kind: "hall", descr: "Tiered lecture theatre seating 800." },
  { id: "lecture-b", name: "Lecture Theatre B", icon: "school", kind: "hall", descr: "Tiered lecture theatre seating 800." },
  { id: "research", name: "Research & Innovation Centre", icon: "lab", kind: "lab", descr: "Research labs, practical sessions and the innovation incubator." },
  { id: "engineering", name: "Faculty of Engineering", icon: "school", kind: "faculty", descr: "Civil, Mechanical, Electrical and Computer Engineering." },
  { id: "sciences", name: "Faculty of Sciences", icon: "school", kind: "faculty", descr: "Physics, Chemistry, Biology and Mathematics." },
  { id: "arts", name: "Faculty of Arts & Humanities", icon: "school", kind: "faculty", descr: "Languages, History and Philosophy." },
  { id: "social", name: "Faculty of Social Sciences", icon: "school", kind: "faculty", descr: "Economics, Politics, Sociology and Psychology." },
  { id: "law", name: "Faculty of Law", icon: "school", kind: "faculty", descr: "Lecture halls and the moot court." },
  { id: "management", name: "Faculty of Management Sciences", icon: "school", kind: "faculty", descr: "Business, Accounting, Banking and Marketing." },
  { id: "medicine", name: "Faculty of Medicine & Health Sciences", icon: "school", kind: "faculty", descr: "Anatomy, Nursing and the simulation ward." },
  { id: "sports-hall", name: "Indoor Sports Hall", icon: "gym", kind: "sport", descr: "Indoor courts and event hall." },
  { id: "gym", name: "University Gymnasium", icon: "gym", kind: "sport", descr: "Fitness floor, weights and wellness rooms." },
  { id: "sports-pavilion", name: "Sports Pavilion", icon: "stadium", kind: "sport", descr: "Sports administration, changing rooms and the pitch-side stand." },
  { id: "male-hostel", name: "Male Hostel", icon: "hotel", kind: "hostel", descr: "Student accommodation: rooms, common room and laundry." },
  { id: "female-hostel", name: "Female Hostel", icon: "hotel", kind: "hostel", descr: "Student accommodation: rooms, common room and laundry." },
  { id: "hostel-reception", name: "Hostel Reception", icon: "hotel", kind: "hostel", descr: "Hostel reception, security desk, common rooms, laundry and recreation." },
  { id: "maintenance", name: "Maintenance Depot", icon: "office", kind: "works", descr: "Campus maintenance, utilities and estates office." },
];
