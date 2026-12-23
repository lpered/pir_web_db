import { headers } from "next/headers";
import { PaddlePricing } from "@/components/paddle-pricing";

export default async function PlansPage() {
  const countryHeader = (await headers()).get("x-vercel-ip-country")?.toUpperCase();
  const countryCode = countryHeader && /^[A-Z]{2}$/.test(countryHeader) ? countryHeader : undefined;

  return <PaddlePricing countryCode={countryCode} />;
}
