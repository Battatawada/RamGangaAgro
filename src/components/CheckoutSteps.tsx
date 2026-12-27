type Props = { hi: boolean; payu: boolean; stage: 1 | 2 | 3 };

export function CheckoutSteps({ hi, payu, stage }: Props) {
  const labels = hi
    ? ["पैकेट", "डिलीवरी", payu ? "PayU" : "बुकिंग", "रसीद"]
    : ["Packs", "Delivery", payu ? "PayU" : "Booking", "Receipt"];
  return (
    <ol className="booking-steps" aria-label={hi ? "ऑर्डर के चरण" : "Checkout progress"}>
      {labels.map((label, i) => (
        <li key={label} aria-current={stage === i ? "step" : undefined} data-complete={stage > i}>
          <span aria-hidden="true">{stage > i ? (
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="m3 8 3 3 7-7" />
            </svg>
          ) : i + 1}</span>
          {label}
        </li>
      ))}
    </ol>
  );
}
