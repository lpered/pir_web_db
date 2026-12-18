import { Suspense } from "react";
import { CheckoutForm } from "@/components/checkout-form";
import { LocalizedFallback } from "@/components/localized-fallback";

export default function CheckoutPage() {
  return (
    <Suspense fallback={<LocalizedFallback message="Loading checkout…" />}>
      <CheckoutForm />
    </Suspense>
  );
}
