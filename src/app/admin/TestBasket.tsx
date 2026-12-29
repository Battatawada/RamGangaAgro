"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { grains, type ShopGrain, packPrice, parcelRegions, retailPostage, rupees, weight } from "@/content/bookings";

export function RefreshTests() {
  const router = useRouter();
  return (
    <button type="button" className="text-link min-h-11" onClick={() => router.refresh()}>
      Refresh list
    </button>
  );
}

export function TestBasket({ packs, example }: { packs: { crop: ShopGrain; grams: number; price: number }[]; example?: { crop: ShopGrain; grams: number; packs: number; freight: number; price: number } }) {
  const [crop, setCrop] = useState(example?.crop ?? packs[0]?.crop);
  const choices = packs.filter(pack => pack.crop === crop);
  const [size, setSize] = useState(example?.grams ?? choices[0]?.grams);
  const [quantity, setQuantity] = useState(String(example?.packs ?? 1));
  const [packaging, setPackaging] = useState("100");
  const [destination, setDestination] = useState(example ? "custom" : "1");
  const [custom, setCustom] = useState(example ? (example.freight / 100).toFixed(2) : "");
  const [trial, setTrial] = useState("");
  const selected = choices.find((p) => p.grams === size);
  if (!selected) return <p role="alert">Set a pack price in Bookings before testing.</p>;
  const count = Number(quantity);
  const grams = size * count + Number(packaging);
  const charges = retailPostage(grams);
  const freight =
    destination === "custom" ? Math.round(Number(custom) * 100) : charges[Number(destination)];
  const subtotal = packPrice(crop, size, count, selected.price) * count;
  return (
    <>
      <label>
        Grain
        <select name="crop" className="field-input" value={crop} onChange={e => {
          const next = packs.find(p => p.crop === e.target.value);
          if (!next) return;
          setCrop(next.crop);
          setSize(next.grams);
          setTrial("");
        }}>
          {Array.from(new Set(packs.map(p => p.crop))).map(slug => (
            <option key={slug} value={slug}>{grains[slug][0]}</option>
          ))}
        </select>
      </label>
      <label>
        Pack size
        <select
          className="field-input"
          name="grams"
          value={size}
          onChange={(e) => {
            setSize(Number(e.target.value));
            setTrial("");
          }}
        >
          {choices.map((p) => (
            <option key={p.grams} value={p.grams}>
              {weight(p.grams)} · {rupees(p.price)}
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label>
          Packs
          <input
            type="number"
            name="packs"
            min={1}
            max={20}
            required
            className="field-input"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />
        </label>
        <label>
          Packaging (g)
          <input
            type="number"
            min={1}
            max={5000}
            required
            className="field-input"
            value={packaging}
            onChange={(e) => setPackaging(e.target.value)}
          />
        </label>
      </div>
      <label>
        India Post Parcel · retail
        <select
          className="field-input"
          value={destination}
          onChange={(e) => setDestination(e.target.value)}
        >
          {parcelRegions.map(([name], i) => (
            <option key={name} value={i}>
              {name} · {rupees(charges[i])}
            </option>
          ))}
          <option value="custom">Enter a counter quote</option>
        </select>
      </label>
      {destination === "custom" ? (
        <label>
          Postage including GST (₹)
          <input
            name="freight"
            type="number"
            min="0"
            max="1000"
            step="0.01"
            required
            className="field-input"
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
          />
        </label>
      ) : (
        <input type="hidden" name="freight" value={(freight / 100).toFixed(2)} />
      )}
      <div className="test-quote tabular-nums" aria-live="polite">
        {example && example.price * example.packs !== subtotal && <p>Original grain subtotal {rupees(example.price * example.packs)}. The test uses current prices.</p>}
        <p>
          Grain <b>{rupees(subtotal)}</b>
        </p>
        <p>
          Postage incl. GST <b>{rupees(freight)}</b>
        </p>
        <p>
          Test total <b>{rupees(subtotal + freight)}</b>
        </p>
        <small>
          From 325217 · {grams} g packed. Check dimensions and destination at the counter. Packaging cost
          is separate.
        </small>
        {freight > 100000 && (
          <p role="alert">The test link allows up to ₹1,000 postage. Try fewer packs.</p>
        )}
      </div>
      <details>
        <summary className="cursor-pointer font-semibold">Compare a different pack price</summary>
        <label className="mt-3 block">
          Trial price per pack (₹)
          <input
            value={trial}
            className="field-input"
            inputMode="decimal"
            type="number"
            min="0"
            step="0.01"
            onChange={(e) => setTrial(e.target.value)}
          />
        </label>
        {trial && (
          <p className="my-2">
            With delivery <strong>{rupees(Math.round(Number(trial) * 100) * count + freight)}</strong>
          </p>
        )}
        <small>For comparison only. The link uses the shop price.</small>
      </details>
    </>
  );
}
