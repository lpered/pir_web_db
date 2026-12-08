import { Suspense } from "react";
import { CheckoutForm } from "@/components/checkout-form";

export default function CheckoutPage() {
  return (
    <Suspense fallback={<p className="text-center text-slate-500">Loading checkout…</p>}>
      <CheckoutForm />
    </Suspense>
  );
}
