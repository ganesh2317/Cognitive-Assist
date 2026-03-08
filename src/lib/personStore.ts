// Person memory storage using localStorage
export interface ConversationMemory {
  id: string;
  date: string;
  summary: string;
  keyTopics: string[];
  transcript: string;
}

export interface Person {
  id: string;
  name: string;
  relationship: string;
  description: string;
  recentMemories: string[];
  conversations: ConversationMemory[];
  lastInteraction: string;
  faceDescriptor?: number[]; // face-api.js descriptor
}

const STORAGE_KEY = "ai_guardian_people";

export function getAllPeople(): Person[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : getDefaultPeople();
  } catch {
    return getDefaultPeople();
  }
}

export function savePeople(people: Person[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(people));
}

export function addPerson(person: Omit<Person, "id">): Person {
  const people = getAllPeople();
  const newPerson: Person = { ...person, id: crypto.randomUUID() };
  people.push(newPerson);
  savePeople(people);
  return newPerson;
}

export function updatePerson(id: string, updates: Partial<Person>) {
  const people = getAllPeople();
  const idx = people.findIndex((p) => p.id === id);
  if (idx !== -1) {
    people[idx] = { ...people[idx], ...updates };
    savePeople(people);
  }
  return people[idx];
}

export function addConversation(personId: string, transcript: string, summary: string, topics: string[]) {
  const people = getAllPeople();
  const person = people.find((p) => p.id === personId);
  if (person) {
    const convo: ConversationMemory = {
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
      summary,
      keyTopics: topics,
      transcript,
    };
    person.conversations.unshift(convo);
    if (person.conversations.length > 50) person.conversations = person.conversations.slice(0, 50);
    person.lastInteraction = new Date().toISOString();
    savePeople(people);
  }
}

export function getPersonById(id: string): Person | undefined {
  return getAllPeople().find((p) => p.id === id);
}

function getDefaultPeople(): Person[] {
  const defaults: Person[] = [
    {
      id: "default-1",
      name: "Ganesh",
      relationship: "Your Son",
      description: "Ganesh visits every weekend and helps with groceries. He works as a software engineer.",
      recentMemories: [
        "You had lunch together yesterday.",
        "He brought your favorite sweets last Friday.",
        "You discussed his upcoming wedding plans.",
      ],
      conversations: [
        {
          id: "c1",
          date: new Date(Date.now() - 86400000).toISOString(),
          summary: "You talked about visiting the doctor tomorrow and discussed medication schedule.",
          keyTopics: ["doctor visit", "medication", "health"],
          transcript: "",
        },
        {
          id: "c2",
          date: new Date(Date.now() - 172800000).toISOString(),
          summary: "Ganesh told you about his promotion at work. You were very happy.",
          keyTopics: ["work", "promotion", "celebration"],
          transcript: "",
        },
      ],
      lastInteraction: new Date(Date.now() - 7200000).toISOString(),
    },
    {
      id: "default-2",
      name: "Sarah",
      relationship: "Your Daughter",
      description: "Sarah is a nurse. She calls every evening and visits on Tuesdays.",
      recentMemories: [
        "She brought flowers last Sunday.",
        "You watched a movie together last week.",
        "She reminded you to take evening medicine.",
      ],
      conversations: [
        {
          id: "c3",
          date: new Date(Date.now() - 43200000).toISOString(),
          summary: "Sarah reminded you to take your evening medicine and asked about your meals.",
          keyTopics: ["medicine", "health", "meals"],
          transcript: "",
        },
      ],
      lastInteraction: new Date(Date.now() - 86400000).toISOString(),
    },
    {
      id: "default-3",
      name: "Dr. Patel",
      relationship: "Your Doctor",
      description: "Dr. Patel is your neurologist. Appointments are every two weeks on Wednesday.",
      recentMemories: [
        "Last checkup showed good progress.",
        "He adjusted your medication dose.",
      ],
      conversations: [
        {
          id: "c4",
          date: new Date(Date.now() - 259200000).toISOString(),
          summary: "Discussed memory exercises and adjusted medication. Next appointment in 2 weeks.",
          keyTopics: ["medication", "memory exercises", "appointment"],
          transcript: "",
        },
      ],
      lastInteraction: new Date(Date.now() - 259200000).toISOString(),
    },
  ];
  savePeople(defaults);
  return defaults;
}
