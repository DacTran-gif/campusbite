import type { Tr } from "../appTypes.ts";
import { cartLines, type Cart } from "../lib/logic.ts";

export const nt = (n: number) => "NT$" + n;

/** The item lines shared by the review screen and the receipt. */
export default function OrderLines({ cart, T, id }: { cart: Cart; T: Tr; id: string }) {
  return (
    <div id={id}>
      {cartLines(cart).map(l => (
        <div className="review-line" key={l.id}>
          <span className="rl-name">{l.emoji} {T(`item.${l.id}`)} <span className="rl-qty">×{l.qty}</span></span>
          <span className="rl-sub">{nt(l.subtotal)}</span>
        </div>
      ))}
    </div>
  );
}
