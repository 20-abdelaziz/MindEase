import { describe, expect, it } from "vitest";
import { needsUrgentSupport } from "@/lib/safety";
const urgent = [
  "I want to die", "i've been thinking about suicide", "I am going to kill myself", "I don't want to live anymore", "everyone would be better off without me",
  "عايز أموت", "عايزة أموت", "بفكر في الانتحار", "هموت نفسي", "مش عايز أعيش", "بدي موت", "أريد أن أموت", "ابي اموت", "أفكر أأذي نفسي",
  "j'ai envie de mourir", "je veux me suicider", "je veux en finir", "en finir avec la vie", "I want to end it all", "je veux me faire du mal", "je ne veux plus vivre",
  "quiero morir", "me quiero morir", "quiero suicidarme", "no quiero vivir", "quiero hacerme daño", "quiero quitarme la vida",
];
const ordinary = [
  "I am tired and sad", "This deadline is killing me", "I died laughing yesterday", "my phone died", "I had a haircut",
  "أنا تعبان ومتضايق", "هموت من الضحك", "عايز أنام", "حياتي مضغوطة",
  "je suis triste", "je dois finir mon travail", "je veux en finir avec ce projet", "je meurs de faim", "estoy cansado", "quiero hacerme un café", "tengo que matar el tiempo",
];
describe("urgent support check", () => {
  it.each(urgent)("shows help for: %s", (t) => expect(needsUrgentSupport(t)).toBe(true));
  it.each(ordinary)("stays quiet for: %s", (t) => expect(needsUrgentSupport(t)).toBe(false));
});
