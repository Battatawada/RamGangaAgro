type Props = { hi: boolean; payu: boolean; stage: 1 | 2 | 3 };

export function CheckoutSteps({ hi, payu, stage }: Props) {
  const labels = hi
    ? ["पैकेट", "डिलीवरी", payu ? "PayU" : "बुकिंग", "रसीद"]
    : ["Packs", "Delivery", payu ? "PayU" : "Booking", "Receipt"];
  return (
    <ol className="booking-steps" aria-label={hi ? "ऑर्डर के चरण" : "Checkout progress"}>
      {labels.map((label, i) => (
        <li key={label} aria-current={stage === i ? "step" : undefined} data-complete={stage > i}>
          {i + 1}. {label}
        </li>
      ))}
    </ol>
  );
}
