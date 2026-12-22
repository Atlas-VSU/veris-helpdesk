import type { FeatureCardProps } from "../types/types";

export const features: FeatureCardProps[] = [
  {
    scene: "report",
    title: "Describe the issue",
    description: "Tell us what you tried, what you expected and what happened instead.",
  },
  {
    scene: "verify",
    title: "Verify your email",
    description: "To view your tickets, enter the code we send to the email address you used.",
  },
  {
    scene: "track",
    title: "Check the status",
    description: "Open My Tickets to see which requests are in progress or resolved.",
  },
  {
    scene: "reply",
    title: "Reply to the team",
    description: "Open the ticket to read our replies and add details or a screenshot.",
  },
];
