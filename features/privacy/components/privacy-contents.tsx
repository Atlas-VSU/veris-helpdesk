import Link from "next/link";
import { privacyPolicy } from "@/features/privacy/entities/privacy-policy";

export function PrivacyContents() {
  return (
    <ul className="mt-3 grid gap-0.5 leading-snug">
      {privacyPolicy.sections.map(({ heading }, index) => (
        <li key={heading}>
          <Link replace className="block py-2 underline-offset-4 hover:text-primary hover:underline" href={`#section-${index + 1}`}>{heading}</Link>
        </li>
      ))}
    </ul>
  );
}
