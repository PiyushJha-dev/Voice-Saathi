import { CircleCheck, Zap } from "lucide-react";
import { BILL, daysUntilDue } from "../data/bill";
import type { Receipt } from "../dialog/types";
import { formatDate, formatWhen } from "../i18n";
import { ConfirmButtons, HomeButton } from "./Buttons";
import type { PanelProps } from "./Panel";

/** Shows the sample bill, or the receipt once the demo payment is done. */
export function BillPanel({ pack, act, receipt }: PanelProps & { receipt: Receipt | null }) {
  if (receipt) {
    return (
      <section className="panel center" data-testid="receipt">
        <CircleCheck className="success-icon" aria-hidden="true" />
        <h2>{pack.ui.paymentDone}</h2>
        <p className="big-amount">₹{receipt.amount}</p>
        <dl className="facts">
          <div><dt>{pack.ui.consumer}</dt><dd>{BILL.consumerName}</dd></div>
          <div><dt>{pack.ui.transactionId}</dt><dd className="txn" data-testid="txn">{receipt.transactionId}</dd></div>
          <div><dt>{pack.ui.paidOn}</dt><dd>{formatWhen(receipt.paidAt, pack)}</dd></div>
        </dl>
        <p className="demo-tag">{pack.ui.noRealMoney}</p>
        <HomeButton pack={pack} act={act} />
      </section>
    );
  }
  const days = daysUntilDue(Date.now());
  return (
    <section className="panel" data-testid="bill">
      <h2 className="with-icon"><Zap aria-hidden="true" /> {pack.ui.billTitle}</h2>
      <p className="muted">{BILL.provider}</p>
      <p className="big-amount"><span className="sr-only">{pack.ui.amount}: </span>₹{BILL.amount}</p>
      <dl className="facts">
        <div><dt>{pack.ui.consumer}</dt><dd>{BILL.consumerName}</dd></div>
        <div><dt>{pack.ui.consumerNo}</dt><dd>•••••• {BILL.consumerNumberLast4}</dd></div>
        <div>
          <dt>{pack.ui.dueDate}</dt>
          <dd>
            {formatDate(BILL.dueDate, pack)}
            {days <= 0 && <strong className="urgent">{days === 0 ? pack.ui.dueToday : pack.ui.overdue}</strong>}
          </dd>
        </div>
      </dl>
      <p className="demo-tag">{pack.ui.noRealMoney}</p>
      <ConfirmButtons pack={pack} act={act} label={`${pack.ui.payBtn} ₹${BILL.amount}`} />
    </section>
  );
}
