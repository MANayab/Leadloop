"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  acceptQuotationAction,
  createInvoiceFromQuotationAction,
  createQuotationAction,
  markQuotationSentAction,
  recordPaymentAction,
  reversePaymentAction,
  rejectQuotationAction,
  updateQuotationAction,
  voidInvoiceAction,
} from "@/lib/finance/actions";
import { createPaymentIdempotencyKey } from "@/lib/finance/idempotency-key";
import { formatInr, formatTaxRate, paiseToInput } from "@/lib/finance/money";

type QuoteItem = {
  id: string;
  description: string;
  quantity: number;
  unitPricePaise: bigint | string;
  lineTotalPaise: bigint | string;
};

type Quote = {
  id: string;
  quoteNumber: string;
  status: string;
  displayStatus: string;
  issueDate: string;
  validUntil: string | null;
  subtotalPaise: bigint | string;
  discountPaise: bigint | string;
  taxRateBps: number;
  taxPaise: bigint | string;
  totalPaise: bigint | string;
  items: QuoteItem[];
};

type Invoice = {
  invoice: {
    id: string;
    quotationId: string | null;
    invoiceNumber: string;
    status: string;
    issueDate: string;
    dueDate: string;
    totalPaise: bigint | string;
  };
  items: QuoteItem[];
  payments: Array<{
    id: string;
    amountPaise: bigint | string;
    method: string;
    paidAt: Date | string;
    reversedPaise: bigint | string;
  }>;
  paidPaise: bigint | string;
  outstandingPaise: bigint | string;
  paymentStatus: string;
};

type DraftItem = { description: string; quantity: number; unitPrice: string };

const emptyItem = (): DraftItem => ({ description: "", quantity: 1, unitPrice: "0.00" });

export function FinancePanel({
  leadId,
  leadName,
  quotations,
  invoices,
  role,
}: {
  leadId: string;
  leadName: string;
  quotations: Quote[];
  invoices: Invoice[];
  role: string;
}) {
  const router = useRouter();
  const [items, setItems] = useState<DraftItem[]>([
    { description: "Service", quantity: 1, unitPrice: "0.00" },
  ]);
  const [validUntil, setValidUntil] = useState("");
  const [editingQuoteId, setEditingQuoteId] = useState<string | null>(null);
  const [discount, setDiscount] = useState("0.00");
  const [taxRate, setTaxRate] = useState("0");
  const [paymentAmounts, setPaymentAmounts] = useState<Record<string, string>>({});
  const [paymentMethods, setPaymentMethods] = useState<Record<string, string>>({});
  const [paymentIdempotencyKeys, setPaymentIdempotencyKeys] = useState<Record<string, string>>({});
  const [reversalAmounts, setReversalAmounts] = useState<Record<string, string>>({});
  const [reversalReasons, setReversalReasons] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(action: () => Promise<{ ok: boolean; error?: string }>) {
    setBusy(true);
    setError("");
    const result = await action();
    setBusy(false);
    if (!result.ok) {
      setError(result.error ?? "Unable to complete this action.");
      return false;
    }
    router.refresh();
    return true;
  }

  function quoteText(quote: Quote) {
    const lines = [
      "Quotation " + quote.quoteNumber,
      "For: " + leadName,
      ...quote.items.map(
        (item) => item.description + " × " + item.quantity + " — " + formatInr(item.lineTotalPaise),
      ),
      "Subtotal: " + formatInr(quote.subtotalPaise),
      "Discount: " + formatInr(quote.discountPaise),
      "Tax: " + formatInr(quote.taxPaise),
      "Total: " + formatInr(quote.totalPaise),
      quote.validUntil ? "Valid until: " + quote.validUntil : "",
    ].filter(Boolean);
    return lines.join("\n");
  }

  async function copyQuote(quote: Quote) {
    try {
      await navigator.clipboard.writeText(quoteText(quote));
      setError("");
    } catch {
      setError("Copy is unavailable in this browser. Select and copy the quotation text manually.");
    }
  }

  return (
    <section className="panel mt-5" aria-labelledby="finance-heading">
      <p className="eyebrow">QUOTATION TO PAYMENT</p>
      <h2 id="finance-heading" className="mt-1 text-xl font-semibold">
        Financial records
      </h2>
      <p className="muted mt-1">
        INR only. Record quotations and payments manually; no money is processed here.
      </p>

      <form
        className="mt-4 space-y-3 border-b border-slate-200 pb-5"
        onSubmit={async (event) => {
          event.preventDefault();
          const payload = { leadId, validUntil: validUntil || undefined, discount, taxRate, items };
          const succeeded = await run(() =>
            editingQuoteId
              ? updateQuotationAction({ id: editingQuoteId, ...payload })
              : createQuotationAction(payload),
          );
          if (succeeded) setEditingQuoteId(null);
        }}
      >
        <h3 className="font-semibold">
          {editingQuoteId ? "Edit draft quotation" : "New draft quotation"}
        </h3>
        {items.map((item, index) => (
          <fieldset className="rounded-xl border border-slate-200 p-3" key={index}>
            <legend className="px-1 text-sm font-medium">Item {index + 1}</legend>
            <label className="block text-sm">
              Description
              <input
                className="field mt-1"
                required
                maxLength={200}
                value={item.description}
                onChange={(event) =>
                  setItems((current) =>
                    current.map((row, i) =>
                      i === index ? { ...row, description: event.target.value } : row,
                    ),
                  )
                }
              />
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <label className="block text-sm">
                Quantity
                <input
                  className="field mt-1"
                  type="number"
                  min="1"
                  max="10000"
                  step="1"
                  required
                  value={item.quantity}
                  onChange={(event) =>
                    setItems((current) =>
                      current.map((row, i) =>
                        i === index ? { ...row, quantity: Number(event.target.value) } : row,
                      ),
                    )
                  }
                />
              </label>
              <label className="block text-sm">
                Unit price (₹)
                <input
                  className="field mt-1"
                  inputMode="decimal"
                  required
                  value={item.unitPrice}
                  onChange={(event) =>
                    setItems((current) =>
                      current.map((row, i) =>
                        i === index ? { ...row, unitPrice: event.target.value } : row,
                      ),
                    )
                  }
                />
              </label>
            </div>
            {items.length > 1 && (
              <button
                className="mt-2 text-sm underline"
                type="button"
                onClick={() => setItems((current) => current.filter((_, i) => i !== index))}
              >
                Remove item
              </button>
            )}
          </fieldset>
        ))}
        <button
          className="secondary touch w-full"
          type="button"
          disabled={items.length >= 50}
          onClick={() => setItems((current) => [...current, emptyItem()])}
        >
          Add item
        </button>
        <label className="block text-sm">
          Valid until (optional)
          <input
            className="field mt-1"
            type="date"
            value={validUntil}
            onChange={(event) => setValidUntil(event.target.value)}
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block text-sm">
            Discount (₹)
            <input
              className="field mt-1"
              inputMode="decimal"
              value={discount}
              onChange={(event) => setDiscount(event.target.value)}
            />
          </label>
          <label className="block text-sm">
            Tax rate (%)
            <input
              className="field mt-1"
              inputMode="decimal"
              value={taxRate}
              onChange={(event) => setTaxRate(event.target.value)}
            />
          </label>
        </div>
        <button className="primary w-full" type="submit" disabled={busy}>
          {editingQuoteId ? "Save draft changes" : "Save draft quotation"}
        </button>
      </form>

      <div className="mt-5">
        <h3 className="font-semibold">Quotations ({quotations.length})</h3>
        {quotations.length ? (
          <ul className="mt-3 space-y-3">
            {quotations.map((quote) => (
              <li className="rounded-xl border border-slate-200 p-3" key={quote.id}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">{quote.quoteNumber}</p>
                    <p className="muted text-sm">
                      {quote.displayStatus} ·{" "}
                      {quote.validUntil ? "Valid until " + quote.validUntil : "No expiry"}
                    </p>
                  </div>
                  <p className="font-semibold tabular-nums">{formatInr(quote.totalPaise)}</p>
                </div>
                <ul className="mt-2 space-y-1 text-sm">
                  {quote.items.map((item) => (
                    <li key={item.id}>
                      {item.description} × {item.quantity} — {formatInr(item.lineTotalPaise)}
                    </li>
                  ))}
                </ul>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    className="secondary touch"
                    type="button"
                    onClick={() => copyQuote(quote)}
                  >
                    Copy text
                  </button>
                  {quote.status === "draft" && (
                    <>
                      <button
                        className="secondary touch"
                        type="button"
                        onClick={() => {
                          setEditingQuoteId(quote.id);
                          setItems(
                            quote.items.map((item) => ({
                              description: item.description,
                              quantity: item.quantity,
                              unitPrice: paiseToInput(item.unitPricePaise),
                            })),
                          );
                          setValidUntil(quote.validUntil ?? "");
                          setDiscount(paiseToInput(quote.discountPaise));
                          setTaxRate(formatTaxRate(quote.taxRateBps));
                        }}
                      >
                        Edit draft
                      </button>
                      <button
                        className="primary touch"
                        type="button"
                        disabled={busy}
                        onClick={() => run(() => markQuotationSentAction({ id: quote.id }))}
                      >
                        Mark sent
                      </button>
                    </>
                  )}
                  {quote.status === "sent" && (
                    <>
                      <button
                        className="primary touch"
                        type="button"
                        disabled={busy}
                        onClick={() => run(() => acceptQuotationAction({ id: quote.id }))}
                      >
                        Mark accepted
                      </button>
                      <button
                        className="secondary touch"
                        type="button"
                        disabled={busy}
                        onClick={() => run(() => rejectQuotationAction({ id: quote.id }))}
                      >
                        Mark rejected
                      </button>
                    </>
                  )}
                  {quote.status === "accepted" &&
                    !invoices.some((invoice) => invoice.invoice.quotationId === quote.id) && (
                      <button
                        className="primary touch"
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          run(() =>
                            createInvoiceFromQuotationAction({
                              quotationId: quote.id,
                              dueDate: new Date(Date.now() + 7 * 86400000)
                                .toISOString()
                                .slice(0, 10),
                            }),
                          )
                        }
                      >
                        Create invoice
                      </button>
                    )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted mt-2">No quotations yet.</p>
        )}
      </div>

      <div className="mt-6">
        <h3 className="font-semibold">Invoices ({invoices.length})</h3>
        {invoices.length ? (
          <ul className="mt-3 space-y-3">
            {invoices.map((record) => {
              const invoice = record.invoice;
              return (
                <li className="rounded-xl border border-slate-200 p-3" key={invoice.id}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold">{invoice.invoiceNumber}</p>
                      <p className="muted text-sm">
                        {record.paymentStatus.replace("_", " ")} · Due {invoice.dueDate}
                      </p>
                    </div>
                    <p className="font-semibold tabular-nums">{formatInr(invoice.totalPaise)}</p>
                  </div>
                  <p className="mt-2 text-sm">
                    Paid {formatInr(record.paidPaise)} · Outstanding{" "}
                    {formatInr(record.outstandingPaise)}
                  </p>
                  {record.items.map((item) => (
                    <p className="muted mt-1 text-sm" key={item.id}>
                      {item.description} × {item.quantity}
                    </p>
                  ))}
                  {record.payments.map((payment) => (
                    <div className="mt-2 rounded-lg bg-slate-50 p-2" key={payment.id}>
                      <p className="muted text-xs">
                        {formatInr(payment.amountPaise)} · {payment.method}
                        {BigInt(payment.reversedPaise) > 0n
                          ? " · reversed " + formatInr(payment.reversedPaise)
                          : ""}
                      </p>
                      {(role === "owner" || role === "admin") &&
                        BigInt(payment.reversedPaise) < BigInt(payment.amountPaise) && (
                          <form
                            className="mt-2 grid grid-cols-2 gap-2"
                            onSubmit={async (event) => {
                              event.preventDefault();
                              const ok = await run(() =>
                                reversePaymentAction({
                                  paymentId: payment.id,
                                  amount:
                                    reversalAmounts[payment.id] ??
                                    paiseToInput(
                                      BigInt(payment.amountPaise) - BigInt(payment.reversedPaise),
                                    ),
                                  reason: reversalReasons[payment.id] ?? "",
                                }),
                              );
                              if (ok) {
                                setReversalAmounts((current) => ({ ...current, [payment.id]: "" }));
                                setReversalReasons((current) => ({ ...current, [payment.id]: "" }));
                              }
                            }}
                          >
                            <label className="col-span-2 block text-xs">
                              Reversal amount (₹)
                              <input
                                className="field mt-1"
                                inputMode="decimal"
                                required
                                value={reversalAmounts[payment.id] ?? ""}
                                onChange={(event) =>
                                  setReversalAmounts((current) => ({
                                    ...current,
                                    [payment.id]: event.target.value,
                                  }))
                                }
                              />
                            </label>
                            <label className="col-span-2 block text-xs">
                              Required reason
                              <input
                                className="field mt-1"
                                maxLength={500}
                                required
                                value={reversalReasons[payment.id] ?? ""}
                                onChange={(event) =>
                                  setReversalReasons((current) => ({
                                    ...current,
                                    [payment.id]: event.target.value,
                                  }))
                                }
                              />
                            </label>
                            <button className="secondary col-span-2" type="submit" disabled={busy}>
                              Record reversal
                            </button>
                          </form>
                        )}
                    </div>
                  ))}
                  {invoice.status === "open" && (
                    <form
                      className="mt-3 grid grid-cols-2 gap-2"
                      onSubmit={async (event) => {
                        event.preventDefault();
                        const idempotencyKey =
                          paymentIdempotencyKeys[invoice.id] ?? createPaymentIdempotencyKey();
                        if (!paymentIdempotencyKeys[invoice.id]) {
                          setPaymentIdempotencyKeys((current) => ({
                            ...current,
                            [invoice.id]: idempotencyKey,
                          }));
                        }
                        const succeeded = await run(() =>
                          recordPaymentAction({
                            invoiceId: invoice.id,
                            amount: paymentAmounts[invoice.id] ?? "",
                            method: paymentMethods[invoice.id] ?? "upi",
                            idempotencyKey,
                          }),
                        );
                        if (succeeded) {
                          setPaymentIdempotencyKeys((current) => {
                            const next = { ...current };
                            delete next[invoice.id];
                            return next;
                          });
                          setPaymentAmounts((current) => ({ ...current, [invoice.id]: "" }));
                        }
                      }}
                    >
                      <label className="col-span-2 block text-sm">
                        Record payment (₹)
                        <input
                          className="field mt-1"
                          inputMode="decimal"
                          required
                          value={paymentAmounts[invoice.id] ?? ""}
                          onChange={(event) =>
                            setPaymentAmounts((current) => ({
                              ...current,
                              [invoice.id]: event.target.value,
                            }))
                          }
                        />
                      </label>
                      <label className="block text-sm">
                        Method
                        <select
                          className="field mt-1"
                          value={paymentMethods[invoice.id] ?? "upi"}
                          onChange={(event) =>
                            setPaymentMethods((current) => ({
                              ...current,
                              [invoice.id]: event.target.value,
                            }))
                          }
                        >
                          <option value="cash">Cash</option>
                          <option value="upi">UPI</option>
                          <option value="bank_transfer">Bank transfer</option>
                          <option value="card">Card</option>
                          <option value="cheque">Cheque</option>
                          <option value="other">Other</option>
                        </select>
                      </label>
                      <button className="primary mt-5" type="submit" disabled={busy}>
                        Add payment
                      </button>
                    </form>
                  )}
                  {invoice.status === "open" && record.paidPaise === 0n && (
                    <button
                      className="secondary mt-2 w-full"
                      type="button"
                      disabled={busy}
                      onClick={() => run(() => voidInvoiceAction({ id: invoice.id }))}
                    >
                      Void invoice
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="muted mt-2">No invoices yet.</p>
        )}
      </div>

      {error && (
        <p className="mt-3 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
