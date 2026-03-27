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
  email?: string;
  profileImage?: string; // base64 jpeg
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

export function deletePerson(id: string) {
  const people = getAllPeople();
  const updatedPeople = people.filter((p) => p.id !== id);
  savePeople(updatedPeople);
}

function getDefaultPeople(): Person[] {
  // Empty default to start fresh without mocks
  const defaults: Person[] = [];
  savePeople(defaults);
  return defaults;
}
