import {
  IdCard,
  ClipboardCheck,
  Stamp,
  MessageSquare,
  Send,
  Clock3,
  FileText,
  Mail,
} from "lucide-react";

export const scenes = {
  verify: [Mail, IdCard],
  track: [Clock3, ClipboardCheck],
  report: [FileText, Stamp],
  reply: [MessageSquare, Send],
};

export const motions: Record<keyof typeof scenes, { base: Keyframe[]; detail: Keyframe[]; direction: number }> = {
  verify: {
    base: [
      { transform: "none" },
      { transform: "rotate(-7deg) scale(.94, 1.04)", offset: .3 },
      { transform: "rotate(3deg)", offset: .65 },
      { transform: "none" },
    ],
    detail: [
      { transform: "none" },
      { transform: "translate(-42%, -28%) rotate(-12deg) scale(.78)", offset: .25 },
      { transform: "translate(25%, -36%) rotate(6deg) scale(1.16)", offset: .60 },
      { transform: "none" },
    ],
    direction: -.65,
  },
  track: {
    base: [
      { transform: "none" },
      { transform: "rotate(-6deg)", offset: .22 },
      { transform: "rotate(5deg)", offset: .45 },
      { transform: "none" },
    ],
    detail: [
      { transform: "none" },
      { transform: "translateY(8%) scale(.94)", offset: .3 },
      { transform: "translateY(-20%) scale(1.12)", offset: .58 },
      { transform: "none" },
    ],
    direction: -Math.PI / 2,
  },
  report: {
    base: [
      { transform: "none" },
      { transform: "none", offset: .38 },
      { transform: "translateY(10%) rotate(-5deg) scale(1.04, .92)", offset: .54 },
      { transform: "translateY(-4%)", offset: .74 },
      { transform: "none" },
    ],
    detail: [
      { transform: "none" },
      { transform: "translate(-15%, -58%) rotate(-12deg)", offset: .28 },
      { transform: "translate(-30%, 0) scale(1.08, .86)", offset: .5 },
      { transform: "translateY(-12%) scale(.98, 1.08)", offset: .7 },
      { transform: "none" },
    ],
    direction: -2.25,
  },
  reply: {
    base: [
      { transform: "none" },
      { transform: "translateY(7%) scale(1.08, .94)", offset: .22 },
      { transform: "translateY(-3%) rotate(3deg)", offset: .68 },
      { transform: "none" },
    ],
    detail: [
      { transform: "none" },
      { transform: "translateY(11%) rotate(-12deg) scale(.9)", offset: .14 },
      { transform: "translate(-5%, -92%) rotate(28deg) scale(1.15)", offset: .45 },
      { transform: "translate(12%, -22%) rotate(-8deg)", offset: .75 },
      { transform: "none" },
    ],
    direction: -Math.PI / 2,
  },
};
