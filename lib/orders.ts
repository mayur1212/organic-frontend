import { apiRequest } from "./account";

export type ServerOrder = {
  id: string; customerName: string; total: number; phone: string; address: string; date: string; status: string; payment: string;
  paymentStatus: "Paid" | "Pending" | "Refund required";
  gatewayOrderId: string | null;
  gatewayPaymentId: string | null;
  gatewayMethod: string | null;
  paidAt: string | null;
  subtotal: number;
  shipping: number;
  discount: number;
  items: { id: string; name: string; quantity: number; unitPrice: number }[];
};

export function orderRequest<T>(path: string, body?: unknown) {
  const method = body ? (path === "/admin" ? "PUT" : "POST") : "GET";
  return apiRequest<T>("orders" + path, method, body);
}

export type CheckoutOptions = { key: string; order_id: string; amount: number; currency: string };
export type PaymentResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type Razorpay = new (options: CheckoutOptions & {
  name: string;
  prefill: { name: string; contact: string };
  handler: (payment: PaymentResponse) => void;
  modal: { ondismiss: () => void };
}) => { open: () => void };

let loading: Promise<Razorpay> | undefined;

export function loadRazorpay() {
  const browser = window as Window & { Razorpay?: Razorpay };
  if (browser.Razorpay) return Promise.resolve(browser.Razorpay);
  loading ??= new Promise<Razorpay>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    const timeout = window.setTimeout(() => finish(), 10000);
    function finish(constructor?: Razorpay) {
      window.clearTimeout(timeout);
      if (constructor) resolve(constructor);
      else {
        script.remove();
        loading = undefined;
        reject(new Error("Razorpay Checkout did not load. Please try again."));
      }
    }
    script.onload = () => finish(browser.Razorpay);
    script.onerror = () => finish();
    document.head.append(script);
  });
  return loading;
}
